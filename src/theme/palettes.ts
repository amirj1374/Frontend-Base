import { ModernTheme } from '@/theme/lightThemes/ModernTheme';
import { PurpleTheme } from '@/theme/lightThemes/PurpleTheme';
import { RedTheme } from '@/theme/lightThemes/RedTheme';
import { OrangeTheme } from '@/theme/lightThemes/OrangeTheme';
import { SteelTealGreen } from '@/theme/lightThemes/SteelTealGreen';
import { TealTheme } from '@/theme/lightThemes/TealTheme';
import { SilverTheme } from '@/theme/lightThemes/SilverTheme';
import { NavyGoldTheme } from '@/theme/lightThemes/NavyGoldTheme';
import { FutureBlueTheme } from '@/theme/lightThemes/FutureBlueTheme';
import { ObsidianMintTheme } from '@/theme/lightThemes/ObsidianMintTheme';
import { SaffronOliveTheme } from '@/theme/lightThemes/SaffronOliveTheme';
import { SandRoseTheme } from '@/theme/lightThemes/SandRoseTheme';
import { TerracottaMossTheme } from '@/theme/lightThemes/TerracottaMossTheme';
import { MulberryLimeTheme } from '@/theme/lightThemes/MulberryLimeTheme';
import { DarkMulberryLimeTheme } from '@/theme/darkThemes/DarkMulberryLimeTheme';
import { GoldenLuxuryTheme } from '@/theme/lightThemes/GoldenLuxuryTheme';

// Dark Themes
import { DarkModernTheme } from '@/theme/darkThemes/DarkModernTheme';
import { DarkOrangeTheme } from '@/theme/darkThemes/DarkOrangeTheme';
import { DarkPurpleTheme } from '@/theme/darkThemes/DarkPurpleTheme';
import { DarkSteelTealGreen } from '@/theme/darkThemes/DarkSteelTealGreen';
import { DarkTealTheme } from '@/theme/darkThemes/DarkTealTheme';
import { DarkSilverTheme } from '@/theme/darkThemes/DarkSilverTheme';
import { DarkRedTheme } from '@/theme/darkThemes/DarkRedTheme';
import { DarkNavyGoldTheme } from '@/theme/darkThemes/DarkNavyGoldTheme';
import { DarkFutureBlueTheme } from '@/theme/darkThemes/DarkFutureBlueTheme';
import { DarkObsidianMintTheme } from '@/theme/darkThemes/DarkObsidianMintTheme';
import { DarkSaffronOliveTheme } from '@/theme/darkThemes/DarkSaffronOliveTheme';
import { DarkSandRoseTheme } from '@/theme/darkThemes/DarkSandRoseTheme';
import { DarkTerracottaMossTheme } from '@/theme/darkThemes/DarkTerracottaMossTheme';
import { CottonCandyMagentaTheme } from '@/theme/lightThemes/CottonCandyMagentaTheme';
import { DarkCottonCandyMagentaTheme } from '@/theme/darkThemes/DarkCottonCandyMagentaTheme';
import { DarkGoldenLuxuryTheme } from '@/theme/darkThemes/DarkGoldenLuxuryTheme';

import { LapisCopperTheme } from '@/theme/lightThemes/LapisCopperTheme';
import { DarkLapisCopperTheme } from '@/theme/darkThemes/DarkLapisCopperTheme';
import { JadePlumTheme } from '@/theme/lightThemes/JadePlumTheme';
import { DarkJadePlumTheme } from '@/theme/darkThemes/DarkJadePlumTheme';

// Keep the picker order independent of the Vuetify registration order.
export const palettes = [
  [ModernTheme, DarkModernTheme],
  [PurpleTheme, DarkPurpleTheme],
  [SteelTealGreen, DarkSteelTealGreen],
  [OrangeTheme, DarkOrangeTheme],
  [TealTheme, DarkTealTheme],
  [SilverTheme, DarkSilverTheme],
  [RedTheme, DarkRedTheme],
  [NavyGoldTheme, DarkNavyGoldTheme],
  [FutureBlueTheme, DarkFutureBlueTheme],
  [ObsidianMintTheme, DarkObsidianMintTheme],
  [SaffronOliveTheme, DarkSaffronOliveTheme],
  [SandRoseTheme, DarkSandRoseTheme],
  [TerracottaMossTheme, DarkTerracottaMossTheme],
  [MulberryLimeTheme, DarkMulberryLimeTheme],
  [CottonCandyMagentaTheme, DarkCottonCandyMagentaTheme],
  [GoldenLuxuryTheme, DarkGoldenLuxuryTheme],
  [LapisCopperTheme, DarkLapisCopperTheme],
  [JadePlumTheme, DarkJadePlumTheme]
] as const;

// Pick the higher contrast of black and white for a solid sRGB fill.
function foreground(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#000000' : '#FFFFFF';
}

export const themes = Object.fromEntries(
  palettes.flat().map((theme) => [
    theme.name,
    {
      ...theme,
      colors: { ...theme.colors, 'on-primary': foreground(theme.colors.primary!), 'on-error': foreground(theme.colors.error!) }
    }
  ])
);
