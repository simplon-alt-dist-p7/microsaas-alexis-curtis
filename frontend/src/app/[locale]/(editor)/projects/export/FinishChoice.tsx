import { useTranslations } from 'next-intl';
import styles from './export.module.scss';

// La finition, mate ou brillante : un choix de l'utilisateur, que Curtis ne recommande pas
// (SPECS § 2.5). Elle ne change pas le PDF : l'écran la rappelle avant d'imprimer.
export const FINISHES = ['matte', 'glossy'] as const;

export type Finish = (typeof FINISHES)[number];

type FinishChoiceProps = {
  // le nom commun des deux boutons radio, propre à chaque pièce
  name: string;
  legend: string;
  finish: Finish;
  onChange: (finish: Finish) => void;
};

// « Mat | Brillant » sous les supports d'une pièce (maquettes D07, M09) : un choix unique, donc
// des boutons radio, cachés sous leur case.
export default function FinishChoice({
  name,
  legend,
  finish,
  onChange,
}: Readonly<FinishChoiceProps>) {
  const t = useTranslations('Export');

  return (
    <fieldset className={styles.finishes}>
      <legend className={styles.visuallyHidden}>{legend}</legend>
      {FINISHES.map((each) => (
        <label key={each} className={styles.finish}>
          <input
            type="radio"
            name={name}
            value={each}
            checked={each === finish}
            onChange={() => onChange(each)}
            className={styles.radio}
          />
          {t(`finishes.${each}`)}
        </label>
      ))}
    </fieldset>
  );
}
