import { mount } from 'svelte';
import './ui/themes.css';
import App from './App.svelte';
import { applyTheme, initialTheme } from './ui/theme';

applyTheme(initialTheme());

const app = mount(App, { target: document.getElementById('app')! });

export default app;
