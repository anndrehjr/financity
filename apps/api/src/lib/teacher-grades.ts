// Nota lançada pelo professor, sempre identificada como tal. Nunca grava tentativa ou resposta em nome do aluno.
import { q, tx } from "./db.js";
import { HttpError } from "./auth.js";
import { assertTeacherStudent } from "./scope.js";

export type TeacherGrade = { assessment_id: number; pct: number; note: string; created_at: Date };

/** Lançamentos em vigor. Tema que o próprio aluno concluiu fica de fora: vale o resultado dele. */
export const activeGrades = (studentId: number) => q<TeacherGrade>(
  `SELECT g.assessment_id,g.pct,g.note,g.created_at FROM teacher_grades g
    WHERE g.student_id=$1 AND g.revoked_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM attempts a WHERE a.student_id=g.student_id AND a.assessment_id=g.assessment_id AND a.status='completed')`, [studentId]);

/** Situação de cada tema da série do aluno, para a tela de lançamento. */
export async function gradeOverview(teacherId: number, studentId: number) {
  await assertTeacherStudent(teacherId, studentId);
  return q<{ assessmentId: number; sort: number; title: string; completed: boolean; pct: number | null; note: string | null; createdAt: Date | null }>(
    `SELECT asm.id "assessmentId",asm.sort,m.title,
            EXISTS (SELECT 1 FROM attempts a WHERE a.student_id=s.id AND a.assessment_id=asm.id AND a.status='completed') completed,
            g.pct,g.note,g.created_at "createdAt"
       FROM students s JOIN classes c ON c.id=s.class_id
       JOIN assessments asm ON asm.grade=c.grade AND asm.status='available'
       JOIN maps m ON m.id=asm.map_id AND EXISTS (SELECT 1 FROM questions x WHERE x.map_id=asm.map_id)
       LEFT JOIN teacher_grades g ON g.student_id=s.id AND g.assessment_id=asm.id AND g.revoked_at IS NULL
      WHERE s.id=$1 ORDER BY asm.sort`, [studentId]);
}

/** Lança a mesma nota em todos os temas ainda não concluídos; um lançamento anterior fica guardado como substituído. */
export async function setTeacherGrade(teacherId: number, studentId: number, pct: number, note: string) {
  const themes = (await gradeOverview(teacherId, studentId)).filter((t) => !t.completed);
  if (!themes.length) throw new HttpError(400, "Este estudante já concluiu todos os temas disponíveis.");
  const ids = themes.map((t) => t.assessmentId);
  await tx(async (c) => {
    await q("UPDATE teacher_grades SET revoked_at=now() WHERE student_id=$1 AND revoked_at IS NULL AND assessment_id = ANY($2::int[])", [studentId, ids], c);
    for (const id of ids) await q("INSERT INTO teacher_grades(student_id,assessment_id,pct,note,teacher_id) VALUES($1,$2,$3,$4,$5)", [studentId, id, pct, note, teacherId], c);
    await q("INSERT INTO admin_log(teacher_id,action,student_id,detail) VALUES($1,'nota_professor',$2,$3)", [teacherId, studentId, `${pct}% em ${ids.length} tema(s)${note ? `: ${note}` : ""}`], c);
  });
  return { themes: ids.length };
}

export async function removeTeacherGrade(teacherId: number, studentId: number) {
  await assertTeacherStudent(teacherId, studentId);
  const rows = await q("UPDATE teacher_grades SET revoked_at=now() WHERE student_id=$1 AND revoked_at IS NULL RETURNING id", [studentId]);
  if (!rows.length) throw new HttpError(404, "Não há nota lançada para desfazer.");
  await q("INSERT INTO admin_log(teacher_id,action,student_id,detail) VALUES($1,'nota_professor_removida',$2,$3)", [teacherId, studentId, `${rows.length} tema(s)`]);
  return { themes: rows.length };
}
