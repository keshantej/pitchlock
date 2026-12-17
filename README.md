# Pitch Lock

Pitch Lock is a browser-based pitch discrimination trainer with a separate singing studio. Audio is synthesized locally. Ear training requires no microphone or account.

## Running locally

Serve this directory with `python3 -m http.server 3000 --bind 127.0.0.1` and open the server root in a modern browser. No build step is required. Run `node --test engine.test.mjs` with Node 24 to check stimulus generation, adaptation and scoring. Use HTTPS for service worker registration and for microphone access outside localhost.

## Training

Start with **Odd one out** in a quiet room at a comfortable volume. Press Space to play, then 1–4 to identify the shifted tone. R replays the sequence before answering and compares the reference with the shifted sound afterward. The scope is schematic so its shape gives no clue. Feedback labels show the frequency of the voice being varied.

- Session settings offer adaptive practice or a fixed 1–200 cent gap for 10, 20 or 40 trials. Adaptive practice resumes at the next gap from the last completed adaptive session for that exercise.
- Exercises add harmonic tones, rising perfect fifths and equal-tempered major triads. In the latter two, only the top note of the pair or the third of the triad changes. Chords can introduce beating and other cues. Compare results within each exercise.
- Progress stores completed sessions in local storage and exports one CSV row per trial. Change is signed in cents, positions are one-based and the session timestamp is UTC. A replay count excludes feedback comparisons. Clearing site data removes this history.

## Threshold protocol

The threshold test is a separate four-alternative forced-choice task. Each trial samples a log-uniform reference from 220 to about 622 Hz, a uniform odd position and an independent sharp or flat direction. The target is `reference × 2^(signed cents / 1200)`. Each sine lasts 480 ms with a 25 ms onset and 40 ms release, followed by a 200 ms gap. Stimuli share the same gain envelope and are scheduled on the Web Audio clock.

The transformed two-down, one-up staircase starts at 50 cents. Two consecutive correct responses reduce the gap, one error increases it, and the run counter resets after a step. Steps multiply or divide by √2 until the second reversal, then by the fourth root of 2. A reversal records the tested gap before the direction changes. The geometric mean of reversals 3–8 estimates the gap near 70.7% correct under stationary conditions (chance is 25%). The run ends at eight reversals or 48 trials. No estimate is reported for fewer than eight reversals or an attempted step outward while already at a bound.

This is a training benchmark. It depends on level, equipment, attention, memory and reference range. Repeat tests under similar conditions and look for consistent changes across sessions. The method follows Levitt, *Transformed Up-Down Methods in Psychoacoustics* (1971), doi:10.1121/1.1912375.

## Singing studio

Open **Exercises → Singing & tuner** to use the original vocal trainer.

- **Match a note**, **Sing an interval**, and **Echo a phrase** use the microphone, with an adaptive tolerance band from ±50¢ down to ±10¢.
- **Higher or lower** and **Name the interval** train the ear with no mic needed.
- **Tuner** shows a live pitch trace and offers an optional reference drone.
- **Start here** lessons for complete beginners: make a sound, move it higher and lower, hold it steady, find your range, then a first set of matches.
- A live **coach** shows which sound to sing (“oh”, “ah”, “oo”, or a hum) and which way to move (“go higher ↑”, “a touch lower ↓”, “hold it”).

Pitch detection uses YIN on 2×-decimated frames. Everything runs on the device; nothing is recorded or uploaded.

**Install:** open https://keshantej.github.io/pitchlock in Safari, then Share → Add to Home Screen.
