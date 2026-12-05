import 'server-only';

const dictionaries = {
  ko: () => import('./dictionaries/ko.json').then((module) => module.default),
  ja: () => import('./dictionaries/ja.json').then((module) => module.default),
};

export const getDictionary = async (locale: string) => {
  if (locale === 'ja') {
    return dictionaries.ja();
  }
  return dictionaries.ko();
};