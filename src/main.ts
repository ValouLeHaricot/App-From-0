import { mount } from 'svelte';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './ui/themes.css';
import App from './App.svelte';
import { applyTheme, initialTheme } from './ui/theme';
import { installerSelectionAuto } from './lib/selectionAuto';

applyTheme(initialTheme());
installerSelectionAuto();

const app = mount(App, { target: document.getElementById('app')! });

export default app;
