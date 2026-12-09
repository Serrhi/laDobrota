// Generates Czech voice-over per scene via ElevenLabs (with timestamps).
// Usage: node vo.mjs [sceneId ...]   (no args = all scenes that do not exist yet)
// The API key is read from the uploads env file at runtime and never printed or stored.
import fs from 'node:fs';
import path from 'node:path';

const KEYFILE = '/root/.claude/uploads/b07ca137-4058-5d7f-8071-565a1b9cf9f2/34e7f5c7-env';
const key = (fs.readFileSync(KEYFILE, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\s]+)"?/m) || [])[1];
if (!key) throw new Error('key not found in env file');

const VOICE = 'JBFqnCBsd6RMkjVDRZzb'; // George
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), 'public', 'vo');
fs.mkdirSync(OUT, { recursive: true });

// Spoken text (phonetic Czech spelling for foreign cheese names so the voice reads them correctly).
export const SCENES = {
  s1: 'La Dobrota. Sýrárna z Mostu.',
  s2: 'Dobrota, která zraje.',
  s3: 'Jsme studentská fiktivní firma. Je nás dvanáct a vybrali jsme patnáct sýrů z osmi zemí Evropy. Z mléka kravského, ovčího i kozího.',
  s4: 'Gouda z Holandska. Kamembér a ementál z Francie. Raklet ze Švýcarska. Čedar z Velké Británie. Karamelový brunost z Norska. Pekoríno z Itálie. Mančego ze Španělska. A ovčí farmářský sýr z České republiky.',
  s5: 'Každý sýr má svůj charakter. Mančego s jemně oříškovou chutí. Kamembér s bílou plísňovou kůrkou a krémovým středem. Ementál s typickými oky.',
  s6: 'Zjistěte, jaký sýr jste vy. La Dobrota. Dobrota, která zraje.',
};

const want = process.argv.slice(2);
const ids = want.length ? want : Object.keys(SCENES).filter((id) => !fs.existsSync(path.join(OUT, id + '.mp3')));
let used = 0;
for (const id of ids) {
  const text = SCENES[id];
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      text, model_id: 'eleven_multilingual_v2',
      voice_settings: { stability: 0.55, similarity_boost: 0.75, style: 0.1, use_speaker_boost: true, speed: 0.95 },
    }),
  });
  if (!res.ok) { console.log(id, 'HTTP', res.status, (await res.text()).slice(0, 300)); process.exit(1); }
  const j = await res.json();
  fs.writeFileSync(path.join(OUT, id + '.mp3'), Buffer.from(j.audio_base64, 'base64'));
  fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ text, alignment: j.alignment }, null, 0));
  used += text.length;
  console.log(id, 'ok', text.length, 'chars');
}
console.log('chars this run:', used);
