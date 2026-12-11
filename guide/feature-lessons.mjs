// Instrument, edition, and application lessons. Each study follows the text that explains it.
export function featureLessons(lesson) {
  return [
    lesson(
      'lead-sheets',
      'tutorial',
      'Lead sheets, chord symbols, and lyrics',
      'Put the words below a melody and the chord changes above it.',
      `<p>A singer and a guitarist can read the same lead sheet. The singer follows the notes and syllables. The guitarist reads a chord name like Cmaj7 and chooses how to play it.</p>
<h2>Sing “Daylight”</h2>
<p>The two dotted quarters each take three eighth notes in 6/8. Sing “Day” on C and “light” on G. The G7/B above “light” tells the guitarist to play G7 with B in the bass.</p>
<div data-example="sung-phrase"></div>
<p>Find <code>id="light"</code> in the melody, then look for <code>light</code> in <code>verses</code> and <code>chords</code>. Change G4 to A4. Both the syllable and G7/B stay with the second note because they use its name.</p>
<p>Each array inside <code>verses</code> gives you another line of words. Use <code>hyphenAfter</code> to join syllables on different notes. To sing two on one note, try <code>{ note: 'day', text: 'la', elideWith: 'mi' }</code> and look for the curve joining them.</p>
<h2>Write a chord symbol</h2>
<p>Change the first root from C to F. The major seventh stays with the new root. Look at the second chord to see how to raise the flat ninth above the line of text.</p>
<div data-example="chord-symbols"></div>
<p>If you plan to transpose the music, use <code>harmony</code> as in the first example. It gives you separate names for the root and bass. Plain text works well for <code>N.C.</code>, which means “no chord.”</p>`,
      'Change the bass of G7/B to D. Add a second verse with “Sing” on <code>day</code> and “here” on <code>light</code>. Check for G7/D above the second note and both verses below it.',
      ['composition', 'performing-parts'],
      ['repo:docs/text-and-lyrics.md', 'repo:docs/chord-symbols.md']
    ),
    lesson(
      'keyboard',
      'tutorial',
      'Keyboard staves, pedals, and octave lines',
      'Write a piano part for two hands and show when to change the pedal.',
      `<p>The brace on a <a href="#lesson/polyphony/grand-staff">grand staff</a> joins the treble and bass staves. Look straight down from the first C in the right hand. What’s the left hand playing?</p>
<h2>One voice for each hand</h2>
<p>The hands start two octaves apart on C5 and C3. Each plays two half notes. Both calls to <code>addStave()</code> use the same system, so VexFlow lines up the hands on beats one and three.</p>
<div data-example="grand-staff"></div>
<h2>Move a note to the bass staff</h2>
<p>The upper line drops from G4 to E3 while the lower voice holds C3. E3 is easier to read on the bass staff. It still belongs to the upper voice.</p>
<div data-example="cross-staff-line"></div>
<p>Find E3 in the upper voice. <code>stave: 'lower'</code> tells VexFlow where to draw it and <code>clef: 'bass'</code> puts it on the right line or space. Moving it into the lower voice would leave the upper voice two beats short and give the lower voice six beats.</p>
<h2>Change the pedal</h2>
<p>Play the phrase an octave higher under the <em>8va</em> line. The bracket below shows when to hold the sustain pedal. The notch under G means lift the pedal and press it again.</p>
<div data-example="pedal-octave"></div>
<p>G appears twice in the pedal list because the release and the new press happen on the same note.</p>`,
      'Change both occurrences of <code>notes[2]</code> to <code>notes[1]</code>. Look for the notch under E. Does the octave line still cover the whole phrase?',
      ['polyphony', 'structured-composition'],
      ['repo:docs/easyscore.md']
    ),
    lesson(
      'modern-keys',
      'tutorial',
      'Microtones and custom key signatures',
      'Add a microtonal accidental or design a key signature for an edition.',
      `<p>Some music calls for pitches between the usual semitones. You can put a sign beside one note or give the player a set of signs at the beginning of the staff.</p>
<h2>Mark one note</h2>
<p>Compare the four accidentals below. Copy the first code, <code>'+'</code>, into the second position. D should now have the same sign as C.</p>
<div data-example="microtones"></div>
<p>These codes tell VexFlow what to print. If your app also plays the score, you’ll need to tell it how to tune each pitch.</p>
<h2>Build a key signature</h2>
<p>The first sign is a flat at G4 and the second is a sharp at E4. Reverse the entries in <code>signs</code> and watch the area beside the clef.</p>
<div data-example="written-signs"></div>
<p>The sharp comes first and stays at E4. The melody still reads <code>Gb4/h, E#4/h</code> because you specified the pitches separately.</p>
<p>Use <code>KeySignaturePresets</code> to name a signature you’ll use again. The makam illustration below shows how a Sabâ signature looks across a clef change.</p>`,
      'Move the sharp in the signature from E4 to E5. Now swap the signs again. Which edit changed the height of the sharp?',
      ['composition-policies', 'engraving-570'],
      ['repo:src/keysignature.ts']
    ),
    lesson(
      'chord-frames',
      'tutorial',
      'Fretboard diagrams, voicings, and right-hand technique',
      'Show how to finger a guitar chord and which way to strum.',
      `<p>A C major symbol gives you several choices on the guitar. A fretboard diagram shows which one to play.</p>
<h2>Two ways to play C</h2>
<p>In the open chord, some strings ring without a finger on a fret. In third position, one finger holds down several strings at once. Look for the line joining them. That’s a <strong>barre</strong>.</p>
<div data-example="guitar-frames"></div>
<p><code>FretDiagram.lookupVoicing()</code> takes the root, tuning, and name of the voicing. Read the fret array from the lowest string up. A zero means open and <code>'x'</code> means muted.</p>
<p>You can supply your own frets if the tuning has no matching voicing. Check the string layout too, especially on instruments like a banjo with a short fifth string.</p>
<h2>Show the strum</h2>
<p>In a flamenco <em>rasgueado</em>, the fingers strum in sequence. The letters identify the fingers and <em>golpe</em> means a tap on the guitar body. Check the legend before you follow the arrows.</p>
<div data-example="rasgueado-golpe"></div>
<p>Find the same strum in the staff and the tab. Change <code>arrows</code> from <code>'strings'</code> to <code>'hand'</code> and read the legend again. Both conventions describe the same movement.</p>`,
      "Set <code>orientation</code> to <code>'horizontal'</code> to put the nut on the left. Find the open G and high E in the first diagram. Trace the third-fret barre from string 5 to string 1 in the second.",
      ['easy-tablature', 'tab'],
      ['repo:src/fretdiagram.ts', 'repo:docs/vf6/m8-guitar.md']
    ),
    lesson(
      'drum-parts',
      'tutorial',
      'Drum kit, single-line percussion, and sticking',
      'Tell the drummer what to hit and which hand to use.',
      `<p>On a drum kit staff, the position and shape of a notehead tell you which drum or cymbal to play. For a single snare drum, one line is often enough.</p>
<h2>Read two sounds on one beat</h2>
<p>Set <strong>Family</strong> to <strong>percussion</strong>. On beat three, look for a cross and an ordinary notehead sharing a stem. Play both sounds together.</p>
<div data-example="easyscore-families"></div>
<h2>Write a paradiddle</h2>
<p>Try tapping R L R R, then L R L L. Each group ends with two strokes from the same hand. Follow the letters below the snare line as you tap.</p>
<div data-example="snare-sticking"></div>
<p><code>PercussionMap</code> gives the snare a position and stem direction. Each call to <code>kit.note()</code> creates a stroke by name. The <code>hands</code> array supplies the letters, and <code>addStickingLine()</code> pairs each one with its note so they line up after formatting.</p>`,
      'Change the fourth letter to L. The rhythm stays the same. Now alternate R and L for all eight notes. Which hand begins each group?',
      ['beaming', 'measures'],
      ['repo:docs/sheets-and-themes.md']
    ),
    lesson(
      'wind-parts',
      'tutorial',
      'Flute keys, accordion registers, and pipe embellishments',
      'Mark a moving flute key, select a set of reeds, or add a pipe embellishment.',
      `<p>Two players can read the same pitch and still need quite different instructions. Here’s how to put those instructions on the note where they matter.</p>
<h2>Which key moves during the trill?</h2>
<p>Both Ds start with the same fingering. Each hand has a group of three keys. The filled circles are closed keys. Look at the right hand in the second diagram.</p>
<div data-example="flute-keys"></div>
<p>In <code>setTrillKey()</code>, R1 starts open and alternates between open and closed. Try R2, another open key. Only the second diagram should change.</p>
<h2>Which reeds sound?</h2>
<p>An accordion register selects the sets of reeds that sound together. The first chord uses one middle rank. The second adds low and high ranks. Compare the dots above the two identical chords.</p>
<div data-example="accordion-ranks"></div>
<p>Remove <code>high: true</code> from the second register and find the missing dot.</p>
<h2>How does the piper approach the note?</h2>
<p>A <em>grip</em> and a <em>taorluath</em> are patterns of finger movements. Give VexFlow the pattern’s name and it supplies the small notes leading into the main note.</p>
<div data-example="piping-graces"></div>
<p>Count the two half notes for the rhythm. The grace notes stay with their half note when the spacing changes.</p>`,
      'Restore the accordion example and remove <code>low: true</code>. Which dot disappears this time?',
      ['easy-families', 'instrument-signs'],
      ['repo:src/flutefingering.ts', 'repo:src/accordionregister.ts', 'repo:src/gracenotegroup.ts']
    ),
    lesson(
      'early-music',
      'tutorial',
      'Four-shape notation and figured bass',
      'Read the shape of a sung note and the intervals above a bass line.',
      `<p>In four-shape singing, you can tell which syllable to sing from the notehead. Try singing the scale below on <em>fa, sol, la, fa, sol, la, mi, fa</em>.</p>
<h2>Follow the shapes up the scale</h2>
<p>Compare the first C with F, four notes into the scale. Both are <em>fa</em>, so they have the same shape.</p>
<div data-example="four-shapes"></div>
<p><code>score.notes()</code> supplies the pitches. <code>applyFourShape('C', notes)</code> tells VexFlow that C is the tonic, the first note of the scale. Move the whole scale to another key and the shapes should follow the same pattern.</p>
<h2>Count up from the bass</h2>
<p>In figured bass, the numbers below the staff tell the accompanist which intervals to play above the bass. Count C as one. E is the third and A is the sixth. Look for 6 over 3 under the first C.</p>
<div data-example="figured-line"></div>
<p>The line after the 6 carries it through the next note. A new stack of 5 over 3 starts on the third note. Change <code>extendTo</code> on the 6 to adjust just the upper line.</p>`,
      'Write the scale from G to G, including F-sharp, and set the tonic to G. Which shape appears on both Gs?',
      ['historical-editions', 'modern-keys'],
      ['repo:docs/white-mensural.md', 'repo:docs/german-lute.md', 'repo:docs/kievan-notation.md']
    ),
    lesson(
      'historical-editions',
      'tutorial',
      'Chant, lute tablature, and historical editions',
      'Group chant notes by syllable and write courses and frets for the lute.',
      `<p>Sing “Do-mi-ne” as you follow the squares on the four-line staff. The movable C clef tells you which line is middle C.</p>
<h2>One syllable at a time</h2>
<p>“Do” has one pitch, “mi” rises through two, and “ne” falls through two. A group of notes sung on one syllable is a <em>neume</em>.</p>
<div data-example="chant-syllables"></div>
<p>Reverse the pitches for “mi”. The pair now descends, and the word stays under the same groups. The syllables guide the spacing here, so there’s no meter to adjust.</p>
<h2>Read French lute tablature</h2>
<p>A <strong>course</strong> is a string or group of strings played together. The line gives you the course and the letter gives you the fret. Follow course 2 from the open string to frets 1 and 2.</p>
<div data-example="lute-courses"></div>
<p>The last sign below the six lines represents an open bass course. Compare the German lute illustration below, where a single sign gives both course and fret without a staff.</p>
<p>For the maxima, longa, breve, and tse-fa-ut clef, see <a href="#lesson/early-notation">White mensural and Kievan notation</a>.</p>`,
      'Move the final bass note from course 7 to course 8 and leave the fret at 0. What changes below the staff?',
      ['early-music', 'early-notation'],
      [
        'repo:src/chantphrase.ts',
        'repo:docs/german-lute.md',
        'repo:docs/white-mensural.md',
        'repo:docs/kievan-notation.md',
      ]
    ),
    lesson(
      'page-layout',
      'tutorial',
      'Lay out systems and printed pages',
      'Fit measures to a screen and choose page turns for a printed part.',
      `<p>On a phone, you can give each line fewer measures. On paper, you also need to give the player time to turn the page.</p>
<h2>Fit the music to the screen</h2>
<p>A row of music is called a <strong>system</strong>. Find the four measures separated by vertical bars in the note string. Reduce the row width. Which measure now starts the second system?</p>
<div data-example="sheet"></div>
<p>A narrower score can be taller. Format the sheet first, then measure its height and resize the drawing surface to fit all the systems.</p>
<h2>Choose a page turn</h2>
<p>This flute duet uses Letter paper. The margins leave room around the music, and the title, subtitle, and footer identify the piece. A system break starts a new row. A page break starts a new page.</p>
<div data-example="paper-edition"></div>
<p><code>pageBreaks: [2]</code> starts page two at measure two. Set <code>pageNumber</code> to <code>2</code> and look for D and G in Flute 1.</p>
<p>Now try <code>[4]</code>. Both flutes should have just a whole-note C left to play. The preview scales a copy of the page, so the paper size stays the same. For longer pieces, browse the <a href="https://vexflow.com/pdfs/">PDF gallery</a>.</p>`,
      'Set <code>pageBreaks</code> to <code>[3]</code>. Switch <code>pageNumber</code> from 1 to 2. Flute 1 should end the first page on D and G and start the next on E and D.',
      ['performing-parts', 'measures'],
      ['repo:docs/vf6/m5.md', 'repo:src/publication.ts']
    ),
    lesson(
      'performing-parts',
      'tutorial',
      'Extract parts and condense a conductor score',
      'Make two flute parts and a conductor’s score from the same duet.',
      `<p>A flutist wants to see just their line. A conductor wants to see where the two flutes play together and where they divide. You can give them both views of the same four measures.</p>
<h2>Print one part</h2>
<p>Each flute has an ID, a name, and four measures. With <code>staves: ['two']</code>, you get Flute 2. Look for C on beats one and three.</p>
<div data-example="flute-parts"></div>
<p>Switch to <code>['one']</code>. Flute 1 moves up to E on beat three. The title still says “Flute 2” because we supplied it separately. Update the title to match the part.</p>
<h2>Put both flutes on one staff</h2>
<p>List both IDs in <code>condense.players</code>. The players start in unison, so you see just one C. On beat three, look for E above the repeated C.</p>
<div data-example="condensed-duet"></div>
<p>By the last measure the flutes are back in unison. Both original lines are still available for the parts. You can also give one player a cue from another part or an alternative passage called an <em>ossia</em>.</p>`,
      'Select Flute 2 again. In both editors, change its first C5 to B4. Find B alone in the part and just below Flute 1’s C in the conductor’s score.',
      ['page-layout', 'structured-composition'],
      ['repo:docs/vf6/m5.md', 'repo:src/publicationview.ts']
    ),
    lesson(
      'score-reading',
      'tutorial',
      'Read notes in time order',
      'Follow a note by name and find out when it starts.',
      `<p>Suppose a reader selects a note and then makes the window narrower. The note might move to another row. How can your app find it again?</p>
<h2>Give each note an ID</h2>
<p>We’ve named the two half notes <code>start</code> and <code>end</code>. Pass the formatted composition and the original <code>staves</code> array to <code>ScoreNavigation</code>. The array supplies the staff IDs and any names you gave them.</p>
<div data-output data-example="score-reader"></div>
<p>Read each description alongside its <strong>onset</strong>, the time since the start of the music. We measure time in whole notes. C starts at zero and G starts at 1/2, one half note later.</p>
<p>After the score wraps, use the ID to restore the selection. Use the new hit regions to locate the note on SVG or Canvas.</p>
<p>You can also <a href="#lesson/styles-lesson/redraw">redraw the score in new colors</a> or <a href="#lesson/fonts-export">save a portable SVG</a>.</p>`,
      'Keep the IDs, shorten C to a quarter note, and give G a dotted half. Look for <code>end</code> in the output. Its onset should now be 1/4.',
      ['measures', 'fonts-export'],
      ['repo:src/scorenavigation.ts', 'repo:docs/portable-svg.md', 'repo:docs/sheets-and-themes.md']
    ),
    lesson(
      'native-handoff',
      'tutorial',
      'From EasyScore to the native API',
      'Take control of where VexFlow puts the staff on the page.',
      `<p>So far, EasyScore has handled the drawing for us. Let’s try placing a staff ourselves, starting with an empty one.</p>
<h2>Position the staff</h2>
<p>A <code>Renderer</code> connects the page element to a drawing surface. We set the size of that surface and get its drawing context. Then we give the staff its own position and width.</p>
<div data-example="native-stave"></div>
<p>Change the second number in <code>new VF.Stave()</code>. The staff lines, clef, and time signature move together. The image itself stays put. To change its dimensions, resize the renderer.</p>
<p>EasyScore gives you native notes too. To see how to build the whole bar by hand, <a href="#lesson/native-lifecycle/native-notes">follow C, D, a rest, and a chord</a> through the voice, formatter, and drawing code.</p>`,
      'Halve the width you pass to <code>new VF.Stave()</code>. Which barline moves? Check where the clef stays before you add notes in the next lesson.',
      ['native-lifecycle', 'native-notes-lesson', 'formatting'],
      ['repo:docs/easyscore.md', 'repo:src/formatter.ts']
    ),
  ];
}
