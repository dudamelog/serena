const brandPalette = {
  blue: '#81A0FB',
  mist: '#F2F5FE',
  lavender: '#D394FD',
  pink: '#FD80DC',
  sky: '#78CFFD',
} as const;

export const colors = {
  brand: brandPalette.blue,
  brandStrong: '#496CB9',
  brandSoft: brandPalette.mist,
  primary: brandPalette.lavender,
  primaryStrong: '#79519E',
  secondary: brandPalette.pink,
  secondaryStrong: '#9E2C79',
  info: brandPalette.sky,
  infoStrong: '#2477A4',
  success: '#1F8245',
  danger: '#C92D3D',
  warning: '#9A6500',
  warningAccent: '#F3C95B',
  ink: '#1A1A2E',
  brandInk: '#24304F',
  onAccent: '#1A1A2E',
  onDanger: '#FFFFFF',
  muted: '#5E6178',
  softMuted: '#6F7286',
  background: '#F7F9FF',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F3F9',
  lavender: '#F3EEFF',
  blueSoft: '#EBF7FF',
  pinkSoft: '#FFF0FA',
  greenSoft: '#EDFFF4',
  redSoft: '#FFF0F1',
  yellowSoft: '#FFFBEB',
  border: 'rgba(36, 48, 79, 0.12)',
  glass: 'rgba(255, 255, 255, 0.72)',
  glassStrong: 'rgba(255, 255, 255, 0.9)',
  glassBorder: 'rgba(129, 160, 251, 0.24)',
  overlay: 'rgba(26, 26, 46, 0.38)',
};

export const gradients = {
  ambient: ['#F2E8FF', colors.brandSoft, '#FFF0FA'] as const,
  brand: [colors.primary, colors.brand] as const,
  hero: [colors.brandSoft, colors.pinkSoft] as const,
};

export const fonts = {
  heading: 'IBMPlexSansCondensed_600SemiBold',
  headingBold: 'IBMPlexSansCondensed_700Bold',
  body: 'Sora_400Regular',
  bodySemiBold: 'Sora_600SemiBold',
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  glass: {
    shadowColor: '#7B5CA8',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 5,
  },
  liquid: {
    shadowColor: '#D394FD',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 22,
    elevation: 6,
  },
};

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};
