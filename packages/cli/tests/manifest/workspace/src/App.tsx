import styles from './button.module.css';

export const App = () => (
  <button className={styles.submit} onClick={() => console.log(1 > 0)}>
    Save
  </button>
);
