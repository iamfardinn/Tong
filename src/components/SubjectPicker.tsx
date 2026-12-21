import { useLang } from "../i18n";
import { sample } from "../data/store";
import type { SubjectId } from "../data/types";

export const subjectIds = Object.keys(sample.subjects) as SubjectId[];

export function SubjectPicker({ value, onChange }: { value: SubjectId; onChange: (s: SubjectId) => void }) {
  const { t, lang } = useLang();
  return (
    <label>
      {t("subject")}
      <select value={value} onChange={(e) => onChange(e.target.value as SubjectId)}>
        {subjectIds.map((s) => <option key={s} value={s}>{sample.subjects[s][lang]}</option>)}
      </select>
    </label>
  );
}
