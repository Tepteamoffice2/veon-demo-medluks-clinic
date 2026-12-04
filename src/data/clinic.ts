// Facts for the homepage. Source: veon/client.json (company.contacts, geography, products_services, facts S-F001…S-F012).
// Disputed numbers (directions count, specialists count, "4 labs", dental Saturday hours) are intentionally absent.

export interface Phone { label: string; display: string; href: string; }
export interface Hours { days: number[]; open: string; close: string; }
export interface Branch {
  key: string;
  street: string;
  address: string;
  role: string;
  phone: Phone;
  hoursText: string[];
  hours: Hours[];
  mapQuery: string;
}

export const phones = {
  main: { label: "Загальний, безкоштовно", display: "0 800 331 393", href: "tel:+380800331393" },
  sich: { label: "Січових стрільців, 70", display: "066 685 91 22", href: "tel:+380666859122" },
  hal: { label: "Галицька, 98", display: "066 175 64 66", href: "tel:+380661756466" },
  lab: { label: "Гаряча лінія лабораторії", display: "0 800 331 383", href: "tel:+380800331383" },
} satisfies Record<string, Phone>;

// days: 1 = Monday … 6 = Saturday (Sunday is not listed on the client's site).
export const branches: Branch[] = [
  {
    key: "sich",
    street: "Січових стрільців, 70",
    address: "м. Івано-Франківськ, вул. Січових стрільців, 70",
    role: "Медична практика і стоматологія",
    phone: phones.sich,
    hoursText: ["пн–пт 9:00–19:00", "сб 9:00–14:00"],
    hours: [
      { days: [1, 2, 3, 4, 5], open: "9:00", close: "19:00" },
      { days: [6], open: "9:00", close: "14:00" },
    ],
    mapQuery: "Івано-Франківськ, вулиця Січових Стрільців, 70",
  },
  {
    key: "hal",
    street: "Галицька, 98",
    address: "м. Івано-Франківськ, вул. Галицька, 98",
    role: "Медична практика",
    phone: phones.hal,
    hoursText: ["пн–пт 8:00–18:00", "сб 9:00–13:00"],
    hours: [
      { days: [1, 2, 3, 4, 5], open: "8:00", close: "18:00" },
      { days: [6], open: "9:00", close: "13:00" },
    ],
    mapQuery: "Івано-Франківськ, вулиця Галицька, 98",
  },
];

export const mapUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export type GroupKey = "women" | "diag" | "internal" | "neuro" | "surgery" | "dental";
export const groups: { key: GroupKey; label: string }[] = [
  { key: "women", label: "Жіноче здоров’я" },
  { key: "diag", label: "Діагностика" },
  { key: "internal", label: "Внутрішні хвороби" },
  { key: "neuro", label: "Нервова система й відновлення" },
  { key: "surgery", label: "Хірургічні та вузькі" },
  { key: "dental", label: "Стоматологія" },
];

export interface Direction { name: string; group: GroupKey; from?: number; anchor?: string; }
// Alphabetical, as an index. Prices "від" only where client.json has them.
export const directions: Direction[] = [
  { name: "аналізи", group: "diag", anchor: "#laboratoriia" },
  { name: "гастроентерологія", group: "internal" },
  { name: "гепатологія", group: "internal" },
  { name: "гінекологія", group: "women", from: 800 },
  { name: "дерматовенерологія", group: "surgery" },
  { name: "ендокринологія", group: "internal" },
  { name: "ендоскопія", group: "diag" },
  { name: "інфектологія", group: "internal" },
  { name: "кардіологія", group: "diag", from: 700 },
  { name: "косметологія", group: "surgery" },
  { name: "мамологія", group: "women" },
  { name: "неврологія", group: "neuro" },
  { name: "нефрологія", group: "internal" },
  { name: "онкогінекологія", group: "women" },
  { name: "отоларингологія", group: "surgery" },
  { name: "проктологія", group: "surgery" },
  { name: "реабілітологія", group: "neuro" },
  { name: "ревматологія", group: "internal" },
  { name: "стоматологія", group: "dental", anchor: "#stomatolohiia" },
  { name: "судинна хірургія", group: "surgery" },
  { name: "терапія", group: "internal" },
  { name: "УЗ-діагностика", group: "diag", from: 300 },
  { name: "урологія", group: "surgery" },
];

export const womenPrograms = [
  { title: "Обстеження для жінок 18–45 років", price: 2800 },
  { title: "Планування вагітності", price: 3600 },
];
export const womenServices = [
  { title: "Консультація гінеколога", price: 800 },
  { title: "Кольпоскопія", price: 600 },
  { title: "Гістероскопія діагностична (офісна)", price: 9000 },
];

export const priceGroups = [
  {
    title: "Кардіологія",
    items: [
      { title: "Консультація кардіолога", price: 700 },
      { title: "ЕКГ без опису", price: 150 },
      { title: "ЕКГ з описом", price: 300 },
      { title: "Холтер, 1 день", price: 1000 },
      { title: "Холтер, 2 дні", price: 1500 },
    ],
  },
  {
    title: "УЗ-діагностика",
    items: [
      { title: "Доплерографія судин шиї", price: 300 },
      { title: "УЗД нирок, наднирників, сечового міхура", price: 600 },
    ],
  },
  {
    title: "Стоматологія",
    items: [{ title: "Професійна гігієна", price: 2000 }],
  },
];

export const socials = [
  { key: "instagram", label: "Instagram", href: "https://www.instagram.com/medluks/" },
  { key: "facebook", label: "Facebook", href: "https://www.facebook.com/medlux.ua/" },
  { key: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@medluks.clinic.official" },
] as const;

export const legal = {
  name: "ФОП Потяк І.В.",
  license: "Ліцензія МОЗ на медичну практику серії АВ № 539772 від 3 червня 2010 р.",
};

export const FUTURE = "Розділ у розробці";
