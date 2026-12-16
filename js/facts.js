/* Element Friends — 💡 Real-world facts. Friends who are real things (water, lava, bees, owls…)
   show one short, true fact on their card, in a little pastel note under their description.
   Make-believe friends (dragons, wizards, golems…) show nothing new. Nothing is saved. Works offline. */
(function (root) {
  'use strict';
  const FACTS = {
    water: 'About 71% of Earth’s surface is covered by water.',
    fire: 'Fire needs three things to burn: heat, fuel and oxygen. Take one away and it goes out.',
    earth: 'Soil forms very slowly: it can take up to 1,000 years for nature to make just 1 cm of it.',
    air: 'The air we breathe is mostly nitrogen (about 78%). Only about 21% is oxygen.',
    steam: 'At sea level, water boils and turns into steam at 100 °C.',
    lava: 'Lava from a volcano can be hotter than 1,000 °C.',
    lightning: 'A bolt of lightning is hotter than the surface of the Sun.',
    rainbow: 'You see a rainbow when the Sun is behind you and shines into raindrops in front of you.',
    snow: 'Most snowflakes have six sides, because of the way water freezes into ice crystals.',
    ice: 'Ice floats because water gets bigger when it freezes, so ice is lighter than the same amount of water.',
    sun: 'Sunlight takes about 8 minutes to travel from the Sun to Earth.',
    moon: 'The Moon is slowly drifting away from Earth, about 3.8 cm every year.',
    star: 'The Sun is our closest star. The next closest, Proxima Centauri, is about 4.2 light-years away.',
    aurora: 'Auroras glow when tiny particles from the Sun crash into gases high above Earth.',
    ocean: 'The Pacific is the biggest and deepest ocean on Earth.',
    mountain: 'Mount Everest is the highest mountain above sea level: 8,849 m tall.',
    volcano: 'The tallest volcano we know is Olympus Mons on Mars, about two and a half times as tall as Mount Everest.',
    glass: 'Glass is made mostly from sand, melted at a very high heat.',
    cactus: 'A cactus stores water in its thick stem, so it can stay alive through long dry spells.',
    bamboo: 'Some kinds of bamboo can grow almost 1 metre in a single day.',
    sunflower: 'Young sunflowers turn to follow the Sun across the sky during the day.',
    sakura: 'In Japan, people celebrate cherry blossom time with hanami: picnics under the blooming trees.',
    rice: 'Rice is the main food for more than half of the people in the world.',
    honey: 'Sealed honey keeps for a very long time. Pots of honey have been found in ancient Egyptian tombs.',
    bee: 'Honeybees do a “waggle dance” to tell the other bees where to find flowers.',
    butterfly: 'Butterflies taste with their feet.',
    owl: 'Owls can’t move their eyes, so they turn their heads instead, up to about 270 degrees.',
    penguin: 'Emperor penguin dads keep their egg warm on their feet through the cold Antarctic winter.',
    whale: 'The blue whale is the biggest animal that has ever lived.',
    dolphin: 'Dolphins sleep with only half of their brain at a time.',
    octopus: 'An octopus has three hearts and blue blood.',
    starfish: 'A sea star can grow back an arm it has lost.',
    seahorse: 'Seahorse dads carry the babies in a pouch on their tummy until they are born.',
    frog: 'Many frogs don’t drink with their mouths: they soak up water through their skin.',
    hedgehog: 'A baby hedgehog is called a hoglet.',
    koala: 'Koalas eat eucalyptus leaves and can sleep up to 18–22 hours a day.',
    panda: 'Giant pandas spend up to 14 hours a day eating, mostly bamboo.',
    planet: 'Jupiter is the biggest planet in our solar system.',
    gold: 'Gold never rusts, which is why ancient gold jewellery still shines today.'
  };
  root.EF_FACTS = { facts: FACTS, of: id => FACTS[id] || '' };
  if (typeof module !== 'undefined' && module.exports) { module.exports = root.EF_FACTS; return; }
  function paint(id) {
    const desc = document.getElementById('detailDesc'); if (!desc) return;
    let box = document.getElementById('detailFact');
    if (!box) {
      box = document.createElement('p'); box.id = 'detailFact'; box.className = 'detail-fact';
      desc.insertAdjacentElement('afterend', box);
    }
    const f = FACTS[id] || '';
    box.hidden = !f;
    box.innerHTML = f ? '<span class="fact-tag"><span aria-hidden="true">💡</span> Real fact</span> <span class="fact-txt"></span>' : '';
    if (f) box.querySelector('.fact-txt').textContent = f;
  }
  document.addEventListener('ef:detail', e => { try { paint(e.detail && e.detail.id); } catch (err) { /* ignore */ } });
})(typeof window !== 'undefined' ? window : globalThis);
