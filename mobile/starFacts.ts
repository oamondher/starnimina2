/**
 * Star4you — Star Facts & Engagement
 * 
 * Daily rotating content to keep users coming back.
 */

export interface StarFact {
  emoji: string;
  title: string;
  fact: string;
  category: "mind-blowing" | "science" | "history" | "mythology" | "fun";
}

export const STAR_FACTS: StarFact[] = [
  { emoji: "🌟", title: "Star Count", fact: "There are more stars in the universe than grains of sand on all of Earth's beaches — about 10²⁴ stars!", category: "mind-blowing" },
  { emoji: "☀️", title: "Our Sun", fact: "The Sun is a G-type main-sequence star. It takes 8 minutes and 20 seconds for its light to reach us.", category: "science" },
  { emoji: "💎", title: "Diamond Star", fact: "BPM 37093, a white dwarf star, has a core made of crystallized carbon — essentially a diamond the size of Earth!", category: "mind-blowing" },
  { emoji: "🔴", title: "Red Giants", fact: "When our Sun becomes a red giant in ~5 billion years, it will expand to engulf Mercury, Venus, and possibly Earth.", category: "science" },
  { emoji: "⚡", title: "Neutron Stars", fact: "A teaspoon of neutron star material would weigh about 6 billion tons on Earth.", category: "mind-blowing" },
  { emoji: "🌌", title: "Milky Way", fact: "Our galaxy contains between 100-400 billion stars and is about 100,000 light-years across.", category: "science" },
  { emoji: "🏛️", title: "Ancient Navigation", fact: "Polynesian sailors navigated thousands of miles of open ocean using only the stars, reading over 150 stars by name.", category: "history" },
  { emoji: "🐻", title: "Ursa Major", fact: "The Big Dipper isn't a constellation — it's an asterism within Ursa Major (Great Bear), one of the 48 constellations listed by Ptolemy.", category: "mythology" },
  { emoji: "🌙", title: "Twinkle Science", fact: "Stars don't actually twinkle! The twinkling effect is caused by Earth's atmosphere bending starlight as it passes through turbulent air layers.", category: "science" },
  { emoji: "💫", title: "Speed of Light", fact: "When you look at a star 100 light-years away, you're seeing it as it was 100 years ago. You're literally looking back in time!", category: "mind-blowing" },
  { emoji: "🔵", title: "Blue Stars", fact: "Blue stars like Rigel are the hottest stars, reaching over 30,000°C. Our Sun's surface is a relatively cool 5,500°C.", category: "science" },
  { emoji: "📐", title: "Star Naming", fact: "The International Astronomical Union (IAU) officially recognizes 336 star names, most derived from Arabic, Greek, or Latin.", category: "history" },
  { emoji: "🎵", title: "Singing Stars", fact: "Stars actually produce sound waves! Scientists have converted stellar vibrations into audible frequencies — each star has its own 'song'.", category: "fun" },
  { emoji: "⭐", title: "Polaris Shift", fact: "Polaris won't always be the North Star. Due to Earth's axial precession, Vega will take its place around the year 13,727.", category: "science" },
  { emoji: "🌊", title: "Star Factories", fact: "Nebulae are star nurseries. The Orion Nebula alone is forming about 700 new stars right now!", category: "science" },
  { emoji: "🏺", title: "Egyptian Stars", fact: "Ancient Egyptians aligned the Great Pyramid of Giza with the star Thuban, which was the North Star ~4,600 years ago.", category: "history" },
  { emoji: "🐍", title: "Hydra", fact: "Hydra is the largest constellation, stretching over 3% of the entire night sky — it takes over 6 hours to cross the horizon.", category: "mythology" },
  { emoji: "🧲", title: "Magnetars", fact: "Magnetars have magnetic fields a quadrillion times stronger than Earth's. Their magnetism could erase your credit card from halfway across the solar system!", category: "mind-blowing" },
  { emoji: "🎂", title: "Star Birthday", fact: "Astronomers estimate that about 7 new stars are born in the Milky Way every year. Happy birthday, new stars!", category: "fun" },
  { emoji: "🔥", title: "Betelgeuse", fact: "Betelgeuse varies in brightness and could go supernova anytime in the next 100,000 years — but would be visible in daylight when it does!", category: "science" },
  { emoji: "🗺️", title: "Star Maps", fact: "The oldest known star map is the Dunhuang Star Atlas from 700 AD China, showing 1,585 stars in 257 groupings.", category: "history" },
  { emoji: "💀", title: "Black Holes", fact: "When the most massive stars die, they collapse into black holes — objects so dense that even light can't escape.", category: "science" },
  { emoji: "🎭", title: "Orion's Belt", fact: "In Japanese mythology, Orion's Belt is called 'Mitsu Boshi' (Three Stars), while in Chinese astronomy it represents the 'Three Officials'.", category: "mythology" },
  { emoji: "✈️", title: "Closest Star", fact: "Proxima Centauri, our nearest stellar neighbor at 4.24 light-years, would take about 73,000 years to reach with current spacecraft.", category: "science" },
  { emoji: "🌈", title: "Star Colors", fact: "Star colors reveal their temperature: red (~3,000°C), orange (~4,500°C), yellow (~5,500°C), white (~7,500°C), blue (~30,000°C+).", category: "science" },
  { emoji: "🧪", title: "We Are Stardust", fact: "Every atom in your body heavier than hydrogen was forged inside a star. We are literally made of star stuff!", category: "mind-blowing" },
  { emoji: "📡", title: "Radio Stars", fact: "Pulsars are rapidly spinning neutron stars that emit beams of radio waves. The fastest known pulsar spins 716 times per second!", category: "science" },
  { emoji: "🌍", title: "Habitable Zone", fact: "About 1 in 5 Sun-like stars in our galaxy may have an Earth-sized planet in the habitable zone. That's billions of potential Earths!", category: "mind-blowing" },
  { emoji: "🎨", title: "Nebula Art", fact: "The Cat's Eye Nebula has 11 concentric rings of gas, each ejected about 1,500 years apart as the central star pulsed.", category: "science" },
  { emoji: "📖", title: "Zodiac Origin", fact: "The 12 zodiac constellations trace a path the Sun follows through the sky (ecliptic), first catalogued by Babylonians around 500 BC.", category: "history" },
];

/** Return today's fact (rotates daily) */
export function getDailyFact(): StarFact {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return STAR_FACTS[dayOfYear % STAR_FACTS.length];
}

/** Return N random facts (excluding the daily one) */
export function getRandomFacts(n: number): StarFact[] {
  const daily = getDailyFact();
  const others = STAR_FACTS.filter((f) => f !== daily);
  const shuffled = others.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

/* ── Constellation Mini-Guide ── */
export interface ConstellationInfo {
  name: string;
  latin: string;
  emoji: string;
  bestSeason: string;
  brightestStar: string;
  myth: string;
  starsCount: number;
}

export const CONSTELLATION_GUIDE: ConstellationInfo[] = [
  { name: "Orion", latin: "Orion", emoji: "🏹", bestSeason: "Winter", brightestStar: "Rigel", myth: "The great hunter of Greek mythology, placed in the sky by Zeus.", starsCount: 7 },
  { name: "Ursa Major", latin: "Ursa Major", emoji: "🐻", bestSeason: "Spring", brightestStar: "Alioth", myth: "The Great Bear, transformed from the nymph Callisto by jealous Hera.", starsCount: 7 },
  { name: "Scorpius", latin: "Scorpius", emoji: "🦂", bestSeason: "Summer", brightestStar: "Antares", myth: "The scorpion sent by Gaia to slay Orion — they're placed on opposite sides of the sky.", starsCount: 18 },
  { name: "Leo", latin: "Leo", emoji: "🦁", bestSeason: "Spring", brightestStar: "Regulus", myth: "The Nemean Lion slain by Hercules as his first labour.", starsCount: 9 },
  { name: "Cygnus", latin: "Cygnus", emoji: "🦢", bestSeason: "Summer", brightestStar: "Deneb", myth: "Zeus disguised as a swan, forming the Northern Cross in the Milky Way.", starsCount: 9 },
  { name: "Cassiopeia", latin: "Cassiopeia", emoji: "👑", bestSeason: "Autumn", brightestStar: "Schedar", myth: "The vain queen chained to her throne in the sky as punishment by Poseidon.", starsCount: 5 },
  { name: "Lyra", latin: "Lyra", emoji: "🎵", bestSeason: "Summer", brightestStar: "Vega", myth: "The lyre of Orpheus, whose music could charm all living things.", starsCount: 5 },
  { name: "Canis Major", latin: "Canis Major", emoji: "🐕", bestSeason: "Winter", brightestStar: "Sirius", myth: "Orion's faithful hunting dog, home to the brightest star in the sky.", starsCount: 8 },
  { name: "Taurus", latin: "Taurus", emoji: "🐂", bestSeason: "Winter", brightestStar: "Aldebaran", myth: "Zeus disguised as a bull to carry Europa across the sea.", starsCount: 19 },
  { name: "Gemini", latin: "Gemini", emoji: "👬", bestSeason: "Winter", brightestStar: "Pollux", myth: "The twins Castor & Pollux, inseparable brothers placed together in the stars.", starsCount: 8 },
  { name: "Aquila", latin: "Aquila", emoji: "🦅", bestSeason: "Summer", brightestStar: "Altair", myth: "The eagle that carried Zeus's thunderbolts, part of the Summer Triangle.", starsCount: 10 },
  { name: "Pegasus", latin: "Pegasus", emoji: "🐴", bestSeason: "Autumn", brightestStar: "Enif", myth: "The winged horse born from the blood of Medusa when Perseus slew her.", starsCount: 9 },
];
