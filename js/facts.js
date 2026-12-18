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
    gold: 'Gold never rusts, which is why ancient gold jewellery still shines today.',
    cloud: 'A fluffy cloud is made of billions of tiny water droplets or ice crystals floating in the air.',
    rain: 'Raindrops are not tear-shaped: small ones are round, and big ones get squashed flat like a bun as they fall.',
    sky: 'The sky looks blue because the air scatters blue sunlight much more than the other colours.',
    fog: 'Fog is really a cloud that touches the ground.',
    hail: 'Hailstones grow by bouncing up and down inside storm clouds, adding a new layer of ice each time.',
    tornado: 'The strongest tornadoes spin with winds faster than 300 km/h.',
    sunset: 'Sunsets look red and orange because sunlight passes through more air, which scatters the blue away.',
    bubble: 'Soap bubbles are round because a ball shape holds the air inside with the smallest skin possible.',
    lake: 'Lake Baikal in Russia is the deepest lake in the world, more than 1,600 m deep.',
    island: 'Greenland is the biggest island in the world.',
    sand: 'A lot of sand is made of quartz, a mineral worn down into tiny grains over a very long time.',
    desert: 'The Sahara is the biggest hot desert. Icy Antarctica counts as a desert too, and it is even bigger!',
    hotspring: 'In Japan, hot springs are called onsen. Snow monkeys in Nagano even take warm baths in them in winter.',
    tree: 'Trees use sunlight to make their food, taking in carbon dioxide and giving out the oxygen we breathe.',
    leaf: 'Leaves are green because of chlorophyll, which helps the plant make food from sunlight.',
    pine: 'Pine trees are evergreen: they keep their green needles all through the winter.',
    mushroom: 'Mushrooms are not plants: they belong to the fungi, a group of living things all of their own.',
    apple: 'Apples float in water, because about a quarter of an apple is air.',
    clover: 'Most clovers have three leaves. Only about 1 in every 5,000 to 10,000 has four.',
    pumpkin: 'A pumpkin is really a fruit, because it grows from a flower and holds seeds inside.',
    cow: 'A cow has one stomach with four parts, which helps it digest tough grass.',
    cat: 'Cats sleep a lot, often 12 to 16 hours a day.',
    dog: 'Every dog’s nose print is different, just like your fingerprints.',
    fox: 'A fox’s big fluffy tail is called a brush.',
    bunny: 'A rabbit’s teeth never stop growing, so chewing hay and grass keeps them short.',
    polarbear: 'A polar bear’s skin is black, and its fur is not really white: each hair is see-through.',
    horse: 'Horses can doze standing up, because their legs can lock in place.',
    duck: 'Ducks keep their feathers waterproof by spreading oil on them from a spot near their tail.',
    turtle: 'A turtle’s shell is part of its skeleton, so it can never climb out of it.',
    crab: 'Most crabs walk sideways.',
    firefly: 'Fireflies make their own light, and they flash it to send signals to each other.',
    jellyfish: 'Jellyfish have no brain, no heart and no bones.',
    snail: 'A snail keeps its shell all its life, and the shell grows bigger as the snail grows.',
    otter: 'Sea otters sometimes hold hands while they sleep, so they don’t drift apart.',
    bat: 'Bats are the only mammals that can really fly.',
    sheep: 'A sheep’s wool keeps growing, so most farm sheep get a haircut called shearing once a year.',
    squirrel: 'Squirrels bury nuts to eat later, and the ones they forget can grow into new trees.',
    swan: 'Baby swans are called cygnets.',
    koi: 'Koi are colourful carp, and some of them live for more than 50 years.',
    pig: 'Pigs roll in mud to keep cool, because they can hardly sweat.',
    parrot: 'Some parrots, like African greys, can learn to say hundreds of words.',
    deer: 'Most kinds of deer grow brand-new antlers every year after the old ones fall off.',
    tea: 'After water, tea is the most popular drink in the world.',
    onigiri: 'Onigiri are Japanese rice balls, often wrapped in a sheet of seaweed called nori.',
    mochi: 'Mochi is made by pounding sticky rice. In Japan, many families eat it at New Year.',
    chocolate: 'Chocolate is made from cacao beans, the seeds of the cacao tree.',
    comet: 'A comet is a giant ball of ice and dust. When it comes near the Sun, it grows a long glowing tail.',
    galaxy: 'We live in a galaxy called the Milky Way, home to hundreds of billions of stars.',
    eclipse: 'In a solar eclipse, the Moon passes between Earth and the Sun and hides the Sun for a little while.',
    meteor: 'Shooting stars are not stars at all: they are tiny bits of space rock burning up high in our air.',
    satellite: 'The Moon is Earth’s natural satellite, and thousands of satellites made by people circle Earth too.',
    telescope: 'In 1610 Galileo used his telescope to discover four moons going around Jupiter.',
    pyramid: 'The Great Pyramid of Giza in Egypt was built about 4,500 years ago.',
    airplane: 'The Wright brothers made the first powered airplane flight in 1903. It lasted just 12 seconds.',
    paper: 'Paper was invented in China about 2,000 years ago.',
    ruby: 'Rubies and sapphires are the same mineral, called corundum. The red ones are rubies.',
    sapphire: 'Sapphires are famous for blue, but they also come in pink, yellow, green and more.',
    emerald: 'Emeralds are a green kind of the mineral beryl, coloured by tiny bits of chromium or vanadium.'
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
