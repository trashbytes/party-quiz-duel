# Example question sets

The app ships **no** question material of its own. Every pool in the app is one you created
in the editor or imported. These files are here as starting points and as a format reference;
they are not loaded by the app.

To use one: open the app, choose **Importieren**, pick the file (or paste its contents). Each
file holds one pool and is replaced on import by an editable copy — import never modifies a
file on disk.

| File | Pool | Topics | Questions |
|---|---|---|---|
| `breites-quiz.json` | Breites Quiz | 13 | 130 |
| `bibel-testament.json` | Bibel Testament | 2 | 80 |
| `kurze-runde.json` | Kurze Runde | 10 | 80 |

They are plain JSON in the app's own envelope, so they also serve as the format reference:

```json
{
  "app": "party-quiz-duel",
  "version": 1,
  "pools": [
    {
      "name": "Mein Pool",
      "custom": true,
      "topics": [
        {
          "name": "Astronomie",
          "questions": [
            { "question": "Welcher Planet ist der Sonne am nächsten?", "answer": "Merkur" }
          ]
        }
      ]
    }
  ]
}
```

The importer is forgiving about the outer shape: it also accepts a bare array of pools, a bare
array of topics, and the old Electron form `{ "pools": [ [topic, …], … ] }`. A question needs
a non-empty `question` and `answer`; a topic needs a name and a `questions` array; a pool needs
a name and a `topics` array.

Every edit of an example belongs in the app, not in this directory — edited pools live in the
browser's storage and come back out through **Exportieren**.
