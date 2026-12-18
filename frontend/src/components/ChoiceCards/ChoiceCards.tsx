import styles from './ChoiceCards.module.scss';

// Une valeur proposée : son nom et, s'il y en a un, un détail (une durée, une longueur).
export type Choice<Value extends string | number> = {
  value: Value;
  name: string;
  detail?: string;
};

type ChoiceCardsProps<Value extends string | number> = {
  // le nom commun des boutons radio, celui sous lequel un formulaire envoie la valeur choisie
  name: string;
  choices: readonly Choice<Value>[];
  checkedValue: Value;
  onChange: (value: Value) => void;
  // form : les cases de 76 px d'un formulaire (M04) ; settings : celles de 64 px des réglages (D04)
  variant: 'form' | 'settings';
};

// Un choix unique en cases, foncée quand elle est choisie. De vrais boutons radio, cachés sous
// leur case : le clavier passe d'une valeur à l'autre avec les flèches, et chaque case
// s'annonce avec son nom et son détail.
export default function ChoiceCards<Value extends string | number>({
  name,
  choices,
  checkedValue,
  onChange,
  variant,
}: Readonly<ChoiceCardsProps<Value>>) {
  return (
    <div className={`${styles.choices} ${styles[variant]}`}>
      {choices.map((choice) => (
        <label key={choice.value} className={styles.choice}>
          <input
            type="radio"
            name={name}
            value={choice.value}
            checked={choice.value === checkedValue}
            onChange={() => onChange(choice.value)}
            className={styles.radio}
          />
          <span className={styles.name}>{choice.name}</span>
          {/* l'espace sépare le nom du détail dans ce qu'entend un lecteur d'écran */}
          {choice.detail !== undefined && (
            <>
              {' '}
              <span className={styles.detail}>{choice.detail}</span>
            </>
          )}
        </label>
      ))}
    </div>
  );
}
