import { useEffect, useMemo, useState } from "react";
import { getClasses, classLabel } from "../../api/classApi";
import { getSubjects } from "../../api/subjectApi";
import { getMyAssignments } from "../../api/assignmentApi";
import { getErrorMessage } from "../../api/api";

// Which classes and subjects a person can pick on a marks screen.
//   admin:   every class and subject
//   teacher: only the classes and subjects they are assigned to
export default function useMarksOptions(isTeacher) {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [pairs, setPairs] = useState([]); // teacher: [{ classId, subjectId }]
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (isTeacher) {
          const mine = await getMyAssignments();
          if (!live) return;
          const classMap = new Map();
          const subjectMap = new Map();
          mine.forEach((a) => { classMap.set(a.classId, a.class); subjectMap.set(a.subjectId, a.subject); });
          setClasses([...classMap.values()]);
          setSubjects([...subjectMap.values()]);
          setPairs(mine.map((a) => ({ classId: a.classId, subjectId: a.subjectId })));
        } else {
          const [c, s] = await Promise.all([getClasses(), getSubjects()]);
          if (!live) return;
          setClasses(c);
          setSubjects(s);
        }
      } catch (e) {
        if (live) setError(getErrorMessage(e));
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; };
  }, [isTeacher]);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => classLabel(a).localeCompare(classLabel(b), undefined, { numeric: true })),
    [classes]
  );

  const subjectsFor = (classId) => {
    const list = isTeacher ? subjects.filter((s) => pairs.some((p) => p.classId === classId && p.subjectId === s.id)) : subjects;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  };

  return { classes: sortedClasses, subjectsFor, loading, error };
}
