import './kit/game/game.css';
import './ui/style.css';
import { App } from './app';

const root = document.getElementById('app')!;
try {
  const app = new App(root);
  // handy in the console and in tests
  (window as unknown as { spojovacka: App }).spojovacka = app;
  void app.boot();
} catch (e) {
  // the only thing that fails here is a browser without WebGL
  console.error(e);
  const card = root.querySelector('.boot')!;
  card.className = 'boot is-sorry';
  card.innerHTML = '<b>Tady to nepůjde</b><p>Hra kreslí pomocí grafické karty a tenhle prohlížeč to neumí. Zkus novější, nebo v něm zapni grafickou akceleraci.</p>';
}
