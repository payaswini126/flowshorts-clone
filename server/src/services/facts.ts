/**
 * Hand-checked fact bank used by the script writer. Every fact carries the public
 * source it was checked against, so each generated short can show its citations.
 */
export interface Fact {
  id: string;
  text: string;
  emoji: string;
  source: string;
  keywords: string[];
}

export interface Niche {
  id: string;
  label: string;
  emoji: string;
  color: string;
  hooks: string[];
  facts: Fact[];
}

export const NICHES: Niche[] = [
  {
    id: 'space',
    label: 'Space Oddities',
    emoji: '🪐',
    color: '#7B5CFF',
    hooks: ['The universe is way weirder than your science teacher admitted.', 'Space facts that sound fake but are completely true.', 'Look up tonight and remember this.'],
    facts: [
      { id: 'sp1', emoji: '🌕', text: 'A single day on Venus lasts 243 Earth days, which is longer than its whole year of 225 days.', source: 'NASA Science: Venus facts', keywords: ['venus', 'planet', 'day', 'year'] },
      { id: 'sp2', emoji: '💫', text: 'One teaspoon of neutron star material would weigh around a billion tons on Earth.', source: 'NASA Imagine the Universe: Neutron stars', keywords: ['neutron', 'star', 'weight'] },
      { id: 'sp3', emoji: '👣', text: 'The footprints left on the Moon can last for millions of years, because there is no wind to erase them.', source: 'NASA: Apollo surface science', keywords: ['moon', 'footprint', 'apollo'] },
      { id: 'sp4', emoji: '☀️', text: 'Sunlight takes about 8 minutes and 20 seconds to reach Earth, so you always see the Sun as it was in the past.', source: 'NASA Space Place: How far away is the Sun', keywords: ['sun', 'light', 'time'] },
      { id: 'sp5', emoji: '🌋', text: 'Olympus Mons on Mars is about 22 kilometres tall, roughly two and a half times the height of Mount Everest.', source: 'NASA Mars Exploration: Olympus Mons', keywords: ['mars', 'volcano', 'mountain', 'everest'] },
      { id: 'sp6', emoji: '🪐', text: 'Saturn is less dense than water, so in a big enough bathtub it would actually float.', source: 'NASA Science: Saturn facts', keywords: ['saturn', 'planet', 'water', 'float'] },
    ],
  },
  {
    id: 'ocean',
    label: 'Deep Ocean',
    emoji: '🐙',
    color: '#1FB5A8',
    hooks: ['We know more about Mars than our own ocean floor.', 'The deep sea is the real alien planet.', 'Things hiding under the waves right now.'],
    facts: [
      { id: 'oc1', emoji: '🗺️', text: 'More than 80 percent of the ocean is still unmapped, unobserved and unexplored.', source: 'NOAA Ocean Service: How much of the ocean have we explored', keywords: ['ocean', 'explore', 'map'] },
      { id: 'oc2', emoji: '🐙', text: 'An octopus has three hearts and copper-based blue blood.', source: 'Smithsonian Ocean: Octopus biology', keywords: ['octopus', 'heart', 'blood'] },
      { id: 'oc3', emoji: '🕳️', text: 'Challenger Deep in the Mariana Trench is nearly 11 kilometres deep, deeper than Everest is tall.', source: 'NOAA Ocean Exploration: Mariana Trench', keywords: ['trench', 'mariana', 'deep', 'everest'] },
      { id: 'oc4', emoji: '🐋', text: 'The blue whale is the largest animal known to have ever lived, bigger than any dinosaur.', source: 'NOAA Fisheries: Blue whale', keywords: ['whale', 'animal', 'largest'] },
      { id: 'oc5', emoji: '🌿', text: 'Scientists estimate that roughly half of the oxygen on Earth is produced in the ocean, mostly by tiny plankton.', source: 'NOAA Ocean Service: How much oxygen comes from the ocean', keywords: ['oxygen', 'plankton', 'breathe'] },
      { id: 'oc6', emoji: '🪸', text: 'The Great Barrier Reef stretches about 2,300 kilometres, the largest coral reef system on the planet.', source: 'Great Barrier Reef Marine Park Authority', keywords: ['reef', 'coral', 'australia'] },
    ],
  },
  {
    id: 'history',
    label: 'Time Machine',
    emoji: '🏛️',
    color: '#FF8A3D',
    hooks: ['History has some seriously confusing timelines.', 'Your history textbook skipped the good parts.', 'These timelines will break your brain.'],
    facts: [
      { id: 'hi1', emoji: '👑', text: 'Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid of Giza.', source: 'Britannica: Cleopatra and Pyramids of Giza', keywords: ['cleopatra', 'egypt', 'pyramid', 'moon'] },
      { id: 'hi2', emoji: '🎓', text: 'Teaching at Oxford University began around 1096, more than two centuries before the Aztec capital Tenochtitlan was founded.', source: 'University of Oxford: History; Britannica: Tenochtitlan', keywords: ['oxford', 'aztec', 'university'] },
      { id: 'hi3', emoji: '🧱', text: 'Despite the myth, the Great Wall of China is not visible to the naked eye from the Moon.', source: 'NASA Earth Observatory: Great Wall from space', keywords: ['china', 'wall', 'myth', 'space'] },
      { id: 'hi4', emoji: '⏱️', text: 'The Anglo-Zanzibar War of 1896 is often called the shortest war in history, lasting under an hour.', source: 'Britannica: Anglo-Zanzibar War', keywords: ['war', 'zanzibar', 'shortest'] },
      { id: 'hi5', emoji: '🏛️', text: 'The Pantheon in Rome still holds the record for the largest unreinforced concrete dome, nearly 1,900 years after it was built.', source: 'Britannica: Pantheon', keywords: ['rome', 'pantheon', 'concrete', 'dome'] },
      { id: 'hi6', emoji: '📏', text: 'Napoleon was about 170 centimetres tall, roughly average for a Frenchman of his time. The short myth came from unit mix-ups and cartoons.', source: 'Britannica: Napoleon I', keywords: ['napoleon', 'height', 'myth', 'france'] },
    ],
  },
  {
    id: 'animals',
    label: 'Wild Kingdom',
    emoji: '🦦',
    color: '#E5487C',
    hooks: ['Animals are smarter and stranger than we think.', 'Nature did not have to go this hard.', 'The animal kingdom is undefeated.'],
    facts: [
      { id: 'an1', emoji: '🦦', text: 'Sea otters often hold paws or wrap themselves in kelp while sleeping, so they do not drift apart.', source: 'Monterey Bay Aquarium: Sea otters', keywords: ['otter', 'sleep', 'kelp'] },
      { id: 'an2', emoji: '🦩', text: 'A group of flamingos is called a flamboyance.', source: 'Smithsonian National Zoo: Flamingos', keywords: ['flamingo', 'group', 'bird'] },
      { id: 'an3', emoji: '🧊', text: 'Wombats are the only known animals that produce cube-shaped poop, thanks to their uniquely stretchy intestines.', source: 'Georgia Tech study, Soft Matter (2021)', keywords: ['wombat', 'cube', 'australia'] },
      { id: 'an4', emoji: '🐝', text: 'Honeybees share the location of flowers with a waggle dance, a discovery that won Karl von Frisch a Nobel Prize in 1973.', source: 'NobelPrize.org: Karl von Frisch', keywords: ['bee', 'dance', 'nobel'] },
      { id: 'an5', emoji: '🐻', text: 'Tardigrades, tiny water bears, survived direct exposure to open space on a 2007 satellite experiment.', source: 'Current Biology (2008), FOTON-M3 mission', keywords: ['tardigrade', 'space', 'survive'] },
      { id: 'an6', emoji: '🐦‍⬛', text: 'Crows can recognise individual human faces and remember people who threatened them for years.', source: 'University of Washington crow study, Animal Behaviour (2010)', keywords: ['crow', 'face', 'memory', 'bird'] },
    ],
  },
  {
    id: 'money',
    label: 'Money Moves',
    emoji: '💸',
    color: '#2F9E44',
    hooks: ['Money rules nobody teaches you in school.', 'Thirty seconds that could change your savings.', 'Your future self will thank you for this.'],
    facts: [
      { id: 'mo1', emoji: '7️⃣', text: 'The rule of 72: divide 72 by your yearly return to estimate how many years it takes your money to double.', source: 'Investor.gov (US SEC): Rule of 72', keywords: ['invest', 'double', 'rule', 'compound'] },
      { id: 'mo2', emoji: '📈', text: 'At a 10 percent yearly return, money roughly doubles every 7 years, and grows about eight times in 21 years.', source: 'Investor.gov compound interest calculator', keywords: ['compound', 'return', 'invest'] },
      { id: 'mo3', emoji: '🔥', text: 'With 6 percent inflation, prices roughly double in about 12 years, so cash under the mattress quietly loses half its value.', source: 'Rule of 72 applied to inflation, Investor.gov', keywords: ['inflation', 'prices', 'cash'] },
      { id: 'mo4', emoji: '🥧', text: 'The 50/30/20 budget, needs, wants and savings, was popularised by Elizabeth Warren in the 2005 book All Your Worth.', source: 'All Your Worth (Warren and Tyagi, 2005)', keywords: ['budget', 'save', 'plan'] },
      { id: 'mo5', emoji: '📜', text: 'The world\'s first government-issued paper money, the jiaozi, appeared in Song dynasty China in the 11th century.', source: 'Britannica: Paper money history', keywords: ['paper', 'money', 'china', 'history'] },
      { id: 'mo6', emoji: '🛟', text: 'An emergency fund covering three to six months of expenses is the most common first goal financial planners suggest.', source: 'US CFPB: Building an emergency fund', keywords: ['emergency', 'save', 'fund'] },
    ],
  },
  {
    id: 'mind',
    label: 'Brain Hacks',
    emoji: '🧠',
    color: '#3B82F6',
    hooks: ['Your brain has cheat codes. Here are a few.', 'Small science-backed habits with big effects.', 'Stop scrolling for a second, this one is for your brain.'],
    facts: [
      { id: 'mi1', emoji: '🧠', text: 'Your brain is about 2 percent of your body weight but uses roughly 20 percent of its energy.', source: 'Scientific American: Why does the brain need so much power', keywords: ['brain', 'energy'] },
      { id: 'mi2', emoji: '🍅', text: 'The Pomodoro Technique, 25 minutes of focus then a short break, was named after a tomato-shaped kitchen timer.', source: 'Francesco Cirillo, The Pomodoro Technique', keywords: ['focus', 'pomodoro', 'productivity', 'study'] },
      { id: 'mi3', emoji: '😴', text: 'Adults need at least seven hours of sleep a night, yet about a third regularly get less.', source: 'US CDC: Sleep and sleep disorders', keywords: ['sleep', 'health'] },
      { id: 'mi4', emoji: '🚶', text: 'Just two to five minutes of light walking after a meal can help lower blood sugar spikes.', source: 'Sports Medicine meta-analysis (2022)', keywords: ['walk', 'health', 'sugar', 'meal'] },
      { id: 'mi5', emoji: '❤️', text: 'Your heart beats around 100,000 times every single day.', source: 'American Heart Association', keywords: ['heart', 'health', 'body'] },
      { id: 'mi6', emoji: '✍️', text: 'Writing notes by hand activates more brain connectivity linked to memory than typing them.', source: 'Frontiers in Psychology, NTNU study (2024)', keywords: ['write', 'memory', 'study', 'notes'] },
    ],
  },
];

export const nicheById = (id: string) => NICHES.find((n) => n.id === id);
