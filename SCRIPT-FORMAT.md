# Script to animation: shot-list format

Open **Script** in Tween Studio. Paste a shot list (JSON) into box 2 and press **Build animation**.
Inside Claude you can also paste plain text into box 1 and press **Ask Claude**. On your own server, paste your story into a chat with Claude and ask for a shot list in this format.

```
Animation script format (JSON). Top level: {"fps":12,"background":"nightroom","actions":[ ... ]}
The setting is a night living room 960x540: a door on the LEFT, a table with a radio in the middle, an armchair and a bookshelf on the RIGHT.
Named places for "to": door, table (= radio), chair, left, center, right, or a number 0-960 (x position).
Every action is {"do": ...} and may have "sec" (duration in seconds). Actions:
 {"do":"enter","to":"table"}                      character appears at the door and walks to a place
 {"do":"walk","to":"chair","run":false}            walk (or run) to a place; sits/turns automatically if needed
 {"do":"say","text":"Hello!","sec":2,"emotion":"happy","gesture":"hands"}   talk with mouth movement. emotion: happy|sad|angry|surprised|thinking|neutral. gesture: none|hands|point|shrug|nod
 {"do":"wait","sec":1}                             stand still
 {"do":"turn","to":"front"}                        front | left | right
 {"do":"radio","state":"on"}                       walks to the radio and switches it on or off
 {"do":"sit"}   {"do":"stand"}                     sit in the armchair / stand up
 {"do":"pickbook"}                                  sits, reaches to the shelf and takes a book
 {"do":"read","sec":6,"pages":2}                    reads the book (takes it first if needed)
 {"do":"pose","name":"Surprised","sec":1.5}         any pose from the Character panel (e.g. "Wave (front)", "Think", "Laugh", "Shrug", "Point", "Jump")
 {"do":"mood","eyes":"happy","mouth":"grin","brow":0}   change the default face. eyes: open|blink|happy|half|down|surprised|look|closed. mouth: smile|closed|grin|open|talk|o|frown|smirk
 {"do":"emote","kind":"exclaim","sec":1}           icon above the head: exclaim|question|heart|sweat|zzz|notes|bubble
 {"do":"prop","kind":"mug","at":[480,300],"sec":2}  show a prop (notes|waves|book|bookopen|mug|radio|radioon|zzz|exclaim|question|heart|sweat|bubble); with "sec" it hides again after that long
 {"do":"hideprop","kind":"mug"}
 {"do":"exit"}                                      walks out through the door
```

The **Dialogue timing** box lists when each line starts and ends, so you can place your recorded audio.
