# Unbundle Behavior Taxonomy

## 5-Layer Label Structure

### Layer A: Vocalization Type

| Label | Description |
|---|---|
| bark | Short, sharp vocalization |
| whine | Sustained high-pitched vocalization |
| growl | Low sustained vocalization |
| howl | Extended vocalization with pitch variation |
| yelp | Short, high-pitched sudden vocalization |
| pant | Rapid open-mouth breathing |
| other | Any vocalization not fitting the above |

### Layer B: Arousal Level

| Label | Description |
|---|---|
| low | Calm, relaxed state |
| medium | Moderately engaged or alert |
| high | Highly activated, intense |

### Layer C: Valence

| Label | Description |
|---|---|
| positive | Likely pleasant emotional state |
| neutral | No clear positive or negative indicators |
| negative | Likely unpleasant emotional state |

### Layer D: Likely State

| Label | Description |
|---|---|
| alert | Vigilant, attending to environment; may indicate guarding behavior |
| play | Engaged in play behavior; positive social interaction |
| attention-seeking | Directed communication toward owner; requesting interaction |
| frustration | Thwarted motivation; inability to reach goal or desired outcome |
| distress | Significant unease; may indicate separation anxiety or fear |
| discomfort | Possible physical discomfort; NOT a medical diagnosis |
| uncertain | Insufficient signal or ambiguous behavioral indicators |

### Layer E: Confidence and Flags

- **confidence**: 0.0 to 1.0 score for each estimate
- **insufficient-signal flags**: audio-too-quiet, audio-too-noisy, no-dog-detected, multiple-dogs-detected, session-too-short, low-overall-confidence

## Rules

- Confidence below 0.4 must use "uncertain" as the primary state
- "Discomfort" must never be presented as a medical diagnosis
- All results must include the safety disclaimer
- Language must always be probabilistic ("likely," "may indicate," "suggests")
