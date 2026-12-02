// The screenshot scenes behind ?shot=start|play|end. Each stages real game
// state (stageScene in world.js) and returns the screen to draw over it, so
// the frame is what the game really looks like and the seed always repeats it.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

export function stageShot(name, world) {
  world.stageScene(name === 'play' ? 'play' : name === 'end' ? 'end' : 'start');
  if (name === 'play') return { screen: SCREEN_PLAY, best: 342 };
  if (name === 'end') return { screen: SCREEN_SUMMARY, best: 1240 };
  return { screen: SCREEN_TITLE, best: 0 };
}
