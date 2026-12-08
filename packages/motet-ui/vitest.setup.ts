import '@testing-library/jest-dom/vitest'
import 'vitest-axe/extend-expect'

// Every test renders against the Motet stylesheet. Vitest compiles it with the
// same plugins as the package build (see `vitest.config.ts`).
import './tests/fixtures/test-styles.css'
