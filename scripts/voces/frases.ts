/** Escribe todo lo que dicen los héroes y los vecinos, para grabarlo. Lo usa `grabar.py`. */
import { getGuideLines, getHeroGuideLines, GUIDE } from '../../src/features/guide/guideLines';
import { getAllLines, getLesson, Line } from '../../src/features/heroTalk/lessons';
import { PORTAL_WORLDS } from '../../src/features/multiverse/worlds';
import { getNeighbourLines } from '../../src/features/neighbours/wishes';

const toBook = (lines: Line[]) => Object.fromEntries(lines.map(({ key, text }) => [key, text]));
console.log(JSON.stringify({
  ...Object.fromEntries(PORTAL_WORLDS.map(({ id }) => [id, toBook([...getAllLines(getLesson(id)!), ...getHeroGuideLines(id)])])),
  vecinos: toBook(getNeighbourLines()),
  [GUIDE]: toBook(getGuideLines())
}, null, 1));
