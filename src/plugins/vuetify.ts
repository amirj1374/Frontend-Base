import { createVuetify } from 'vuetify';
import { scrollDialogField } from './scrollDialogField';
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg';
import { icons } from './mdi-icon'; // Import icons from separate file

import { themes } from '@/theme/palettes';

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
    themes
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
