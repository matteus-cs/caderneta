import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Task 1: Environment Setup & Base Styling', () => {
  it('package.json contains all required scripts', () => {
    const pkgPath = path.join(process.cwd(), 'package.json');
    expect(fs.existsSync(pkgPath)).toBe(true);
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    
    expect(pkg.scripts).toBeDefined();
    expect(pkg.scripts.dev).toBe('next dev');
    expect(pkg.scripts.build).toBe('next build');
    expect(pkg.scripts.start).toBe('next start');
    expect(pkg.scripts.lint).toBe('eslint .'); // next lint foi removido no Next 16
    expect(pkg.scripts.test).toBe('vitest run');
    expect(pkg.scripts.seed).toBe('npx tsx scripts/seed.ts');
    expect(pkg.scripts.tsc).toBe('tsc --noEmit');
  });

  it('src/app/globals.css contains notebook paper and blue ink CSS theme variables/rules', () => {
    const cssPath = path.join(process.cwd(), 'src/app/globals.css');
    expect(fs.existsSync(cssPath)).toBe(true);
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    // Should include @import "tailwindcss" or @import "@tailwindcss/postcss" / tailwind directives
    expect(cssContent).toContain('@import');
    // Should define notebook paper tokens (background, line color, red margin line, blue ink text)
    expect(cssContent).toContain('--notebook-bg');
    expect(cssContent).toContain('--notebook-line');
    expect(cssContent).toContain('--notebook-margin');
    expect(cssContent).toContain('--ink-blue');
  });

  it('src/app/layout.tsx exists and defines the root layout shell wrapper with system fonts', () => {
    const layoutPath = path.join(process.cwd(), 'src/app/layout.tsx');
    expect(fs.existsSync(layoutPath)).toBe(true);
    const layoutContent = fs.readFileSync(layoutPath, 'utf-8');

    expect(layoutContent).toContain('export default');
    expect(layoutContent).toContain('<html');
    expect(layoutContent).toContain('<body');
    expect(layoutContent).toContain('globals.css');
  });
});
