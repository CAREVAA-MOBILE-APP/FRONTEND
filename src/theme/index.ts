// Carevaa brand – the same colours as the website (www.carevaa.com, default theme)
export const colors = {
  primary: '#2E1A47', // deep purple – headings, dark buttons
  primaryHover: '#21122F',
  secondary: '#D9466F', // pink – main actions
  secondaryDark: '#BF3A5F',
  accent: '#7048C2', // purple – links, icons
  deep: '#25133D',
  deep2: '#341C55',
  deep3: '#43266B',
  onDeep: '#D5C3FF',
  tint: '#FAF6F8',
  mint: '#F0EAFB',
  cream: '#FCFAFB',
  white: '#FFFFFF',
  text: '#2E1A47',
  textSoft: '#5B5470',
  textMuted: '#8A8399',
  border: '#ECE6F0',
  borderStrong: '#D9D1E2',
  pinkSoft: '#FBEAF0',
  purpleSoft: '#F0EAFB',
  success: '#16835A',
  successSoft: '#E5F5EE',
  warning: '#B26A00',
  warningSoft: '#FFF4E0',
  danger: '#C62D3F',
  dangerSoft: '#FDECEE',
  info: '#2F6FD6',
  infoSoft: '#E8F0FD',
};

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 };
export const space = (n: number) => n * 4;

export const font = {
  h1: { fontSize: 26, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '800' as const, color: colors.text },
  h3: { fontSize: 17, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.textSoft },
  tiny: { fontSize: 11.5, color: colors.textMuted },
};

export const shadow = {
  card: {
    shadowColor: '#2E1A47',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  soft: {
    shadowColor: '#2E1A47',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
};

export const gradients = {
  brand: [colors.secondary, colors.accent] as const,
  deep: [colors.deep, colors.deep2, colors.deep3] as const,
};
