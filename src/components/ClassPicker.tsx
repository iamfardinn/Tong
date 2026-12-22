import { useBi, useLang } from "../i18n";
import { CLASSES, GROUPS, hasGroups } from "../data/syllabus";

export interface ClassChoice { classLevel: string; group: string }

/** School or college, then the class, then (from Class 9) the group. */
export function ClassPicker({ value, onChange }: { value: ClassChoice; onChange: (v: ClassChoice) => void }) {
  const { lang } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const stage = CLASSES.find((c) => c.id === value.classLevel)?.stage;
  return (
    <fieldset className="class-picker">
      <legend>{bn ? "তোমার ক্লাস" : "Your class"}</legend>
      {(["school", "college"] as const).map((st) => (
        <div key={st} className="cp-row">
          <small>{st === "school" ? (bn ? "স্কুল" : "School") : bn ? "কলেজ" : "College"}</small>
          <div className="chips-row" role="group" aria-label={st}>
            {CLASSES.filter((c) => c.stage === st).map((c) => (
              <button type="button" key={c.id} aria-pressed={value.classLevel === c.id}
                onClick={() => onChange({ classLevel: c.id, group: hasGroups(c.id) ? value.group : "" })}>{tx(c.label)}</button>
            ))}
          </div>
        </div>
      ))}
      {hasGroups(value.classLevel) && (
        <div className="cp-row">
          <small>{bn ? "বিভাগ" : "Group"}</small>
          <div className="chips-row" role="group" aria-label={bn ? "বিভাগ" : "Group"}>
            {GROUPS.map((g) => <button type="button" key={g.id} aria-pressed={value.group === g.id} onClick={() => onChange({ ...value, group: g.id })}>{tx(g.label)}</button>)}
          </div>
        </div>
      )}
      {stage === undefined && <p className="hint">{bn ? "ক্লাস অনুযায়ী সিলেবাস আর প্রশ্ন দেখাবে।" : "Your syllabus and questions follow your class."}</p>}
    </fieldset>
  );
}

/** Ready to save: a class, and a group when the class has groups. */
export const classComplete = (v: ClassChoice) => !!v.classLevel && (!hasGroups(v.classLevel) || !!v.group);

/** "Class 9–10 (SSC) · Science" */
export function useClassLabel() {
  const tx = useBi();
  return (classLevel?: string, group?: string) => {
    const c = CLASSES.find((x) => x.id === classLevel);
    if (!c) return "";
    const g = GROUPS.find((x) => x.id === group);
    return g ? `${tx(c.label)} · ${tx(g.label)}` : tx(c.label);
  };
}
