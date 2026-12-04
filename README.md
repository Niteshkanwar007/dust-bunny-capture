# Dust Bunnies: After Hours

A browser-playable 3D gameplay study for a stylised office-cleaning game. You are the facility manager on the late shift. Dust bunnies have escaped the vents, and the morning crew is due in 90 seconds.

## Play
- **WASD** to move.
- **Mouse** to look around (click the scene to lock the pointer).
- **Hold Space** to run the vacuum.
- **E** or the upgrade control to fit the wider nozzle once you have 500 points.

Capture dust bunnies before the shift timer expires. Consecutive captures build a score combo.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

This is a browser proof-of-concept built with React, Three.js and React Three Fiber. The environment, furniture, vacuum silhouette, dust-bunny forms, movement behaviours, suction interaction and HUD are composed in code for this prototype. This is a mechanics and visual-direction study, not the finished Unity production game. Production can use a Unity pipeline with dedicated character art, animation, audio, level design and platform optimisation.