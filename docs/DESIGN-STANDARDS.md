# KIAN design standards — agreed direction

## Administration
Tile-based navigation is mandatory for every functional menu level. No persistent sidebar, tree navigation, mega menu, or list-only module launcher. Home tiles open dedicated module pages; submenus and nested action groups use consistent responsive tiles and real links. Breadcrumb and back-to-workspace remain available. Tables and forms are appropriate for actual records and editing tasks, not as replacements for menu tiles. Utility controls such as search, user profile, language, notifications and tenant selection may use compact popovers.

Premium visual direction: restrained palette, high-quality typography, purposeful gradients, consistent iconography, subtle elevation, light/dark/system appearance and reduced-motion support. Avoid fake KPI numbers and excessive visual noise. Support mobile, desktop, keyboard access, visible focus, meaningful labels, empty/error/loading states, and RTL/LTR. Favor short, predictable paths to frequent tasks and preserve navigational context. Module permissions and tenant scoping must come from the server; a hidden tile is not authorization.

## AOD/VOD
Use ShahinKian/public-site as the actual template reference. Preserve its recognizable layout and media presentation while migrating assets/components and replacing demo records and nonfunctional links with real routes and API data. Improve cinematic presentation, audio/video discovery, accessibility, responsive behavior and playback UX. The existing portal scaffold is not the final migrated template.

## Learning and other portals
Use a distinct education-focused visual system, with clear course discovery, enrollment, lesson navigation, progress and accessible assessment UI. Other surfaces should be tailored to the user's task, not copies of the media portal.

## Acceptance and CI
Before advancing a package, require successful GitHub Actions shared-package typechecks, workspace typecheck and production builds. Keep strict type checking enabled. Add focused behavioral and browser tests as real screens are developed. Visual quality requires browser review at desktop and mobile sizes; a green compiler build alone is insufficient. New packages must declare their own dependencies and types, rather than relying on application-local node_modules. Record known limitations. No secrets or bearer tokens in localStorage. Lockfile is still pending; CI resolution is not yet fully reproducible.

F02-Premium candidate: upgraded workspace surfaces and tile styling; real nested section routes, breadcrumb hierarchy, keyboard search (Ctrl/Cmd+K on workspace), existing favorites and theme preferences. Section destinations explicitly remain placeholders until operational screens are connected. Browser visual/accessibility testing not yet performed; CI must pass before next feature package.
