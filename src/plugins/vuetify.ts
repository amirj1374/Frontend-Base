import { createVuetify } from 'vuetify';
import { scrollDialogField } from './scrollDialogField';
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg';
import { icons } from './mdi-icon'; // Import icons from separate file

// Light Themes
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

export default createVuetify({
  // SFC tags and directives are imported on demand by vite-plugin-vuetify.
  // Keep runtime-only components explicit if a dynamic name is introduced.
  icons: {
    defaultSet: 'mdi',
    aliases: {
      ...aliases,
      ...icons
    },
    sets: {
      mdi
    }
  },
  theme: {
    defaultTheme: 'DarkSaffronOliveTheme',
    themes: {
      // Light Themes
      ModernTheme,
      PurpleTheme,
      RedTheme,
      OrangeTheme,
      SteelTealGreen,
      TealTheme,
      SilverTheme,
      NavyGoldTheme,
      // Dark Themes
      DarkModernTheme,
      DarkOrangeTheme,
      DarkPurpleTheme,
      DarkSteelTealGreen,
      DarkTealTheme,
      DarkSilverTheme,
      DarkRedTheme,
      DarkNavyGoldTheme,
      FutureBlueTheme,
      DarkFutureBlueTheme,
      ObsidianMintTheme,
      DarkObsidianMintTheme,
      SaffronOliveTheme,
      DarkSaffronOliveTheme,
      SandRoseTheme,
      DarkSandRoseTheme,
      TerracottaMossTheme,
      DarkTerracottaMossTheme,
      MulberryLimeTheme,
      DarkMulberryLimeTheme,
      CottonCandyMagentaTheme,
      DarkCottonCandyMagentaTheme,
      GoldenLuxuryTheme,
      DarkGoldenLuxuryTheme,
      LapisCopperTheme,
      DarkLapisCopperTheme,
      JadePlumTheme,
      DarkJadePlumTheme
    }
  },
  defaults: {
    // Application-wide validation timing (see docs/development/FORMS.md): a field
    // is validated when it loses focus, then live while it is invalid, and every
    // field is validated on submit. Inputs inherit this from their <v-form>.
    VForm: {
      validateOn: 'submit lazy'
    },
    VDialog: {
      contentProps: { onWheelCapture: scrollDialogField }
    },
    VBtn: {},
    VCard: {
      rounded: 'md'
    },
    VTextField: {
      rounded: 'lg',
      variant: 'outlined'
    },
    VSelect: {
      variant: 'outlined'
    },
    VTooltip: {
      // set v-tooltip default location to top
      location: 'top'
    }
  }
});
