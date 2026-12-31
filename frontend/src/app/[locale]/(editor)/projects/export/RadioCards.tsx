import styles from './export.module.scss';

// Une option de la mise en page : son nom, ce qu'elle coûte en feuilles et en passages, et si
// elle est possible.
export type RadioCard<Value extends string> = {
  value: Value;
  name: string;
  // absent le temps que l'API calcule la mise en page de cette option
  detail?: string;
  disabled?: boolean;
};

type RadioCardsProps<Value extends string> = {
  name: string;
  cards: readonly RadioCard<Value>[];
  checkedValue: Value;
  onChange: (value: Value) => void;
};

// Des options en cartes (maquette M09) : de vrais boutons radio, cachés sous leur carte, que le
// clavier parcourt avec les flèches ; le carré dessiné montre l'option choisie.
export default function RadioCards<Value extends string>({
  name,
  cards,
  checkedValue,
  onChange,
}: Readonly<RadioCardsProps<Value>>) {
  return (
    <div className={styles.radioCards}>
      {cards.map((card) => (
        <label key={card.value} className={styles.radioCard}>
          <input
            type="radio"
            name={name}
            value={card.value}
            checked={card.value === checkedValue}
            disabled={card.disabled}
            onChange={() => onChange(card.value)}
            className={styles.radio}
          />
          <span className={styles.radioMark} aria-hidden="true" />
          <span className={styles.radioText}>
            <span className={styles.radioName}>{card.name}</span>
            {/* l'espace sépare le nom du détail dans ce qu'entend un lecteur d'écran */}
            {card.detail !== undefined && (
              <>
                {' '}
                <span className={styles.radioDetail}>{card.detail}</span>
              </>
            )}
          </span>
        </label>
      ))}
    </div>
  );
}
