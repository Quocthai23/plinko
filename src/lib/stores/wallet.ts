import { writable } from 'svelte/store';

export const userId = writable<string>('');
export const username = writable<string>('');

const generateUserId = (): string => {
  return (
    'user_' +
    Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15)
  );
};

const generateDefaultUsername = (): string => {
  const adjectives = [
    'Cool',
    'Fast',
    'Wild',
    'Neon',
    'Dark',
    'Good',
    'Wise',
    'Pure',
    'Rare',
    'Epic',
    'Safe',
    'Real',
    'True',
    'Free',
    'Hard',
    'Soft',
    'Deep',
    'High',
    'Gold',
    'Cyan',
  ];
  const nouns = [
    'Wolf',
    'Lion',
    'Bear',
    'Hawk',
    'Owl',
    'Fox',
    'Ace',
    'Pro',
    'Star',
    'Bot',
    'Elf',
    'Orc',
    'Imp',
    'Gem',
    'Ray',
    'Sky',
    'Spy',
    'Tag',
    'Web',
    'Zip',
  ];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const number = Math.floor(Math.random() * 100);
  return `${adjective}${noun}${number}`;
};

export const initializeUserId = () => {
  const storedUserId = localStorage.getItem('plinko_user_id');
  if (storedUserId) {
    userId.set(storedUserId);
  } else {
    const newUserId = generateUserId();
    localStorage.setItem('plinko_user_id', newUserId);
    userId.set(newUserId);
  }

  const storedUsername = localStorage.getItem('plinko_username');
  if (storedUsername) {
    username.set(storedUsername);
  } else {
    const defaultUsername = generateDefaultUsername();
    localStorage.setItem('plinko_username', defaultUsername);
    username.set(defaultUsername);
  }
};

export const updateUsername = (newUsername: string) => {
  const trimmedUsername = newUsername.trim();
  if (trimmedUsername) {
    localStorage.setItem('plinko_username', trimmedUsername);
    username.set(trimmedUsername);
  }
};

export const updateRandomUsername = () => {
  const randomUsername = generateDefaultUsername();
  localStorage.setItem('plinko_username', randomUsername);
  username.set(randomUsername);
};
