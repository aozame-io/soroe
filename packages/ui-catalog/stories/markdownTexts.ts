/** The texts of the Markdown stories, as someone would type them. */
export const GUIDE = `# Brewing tea

Good tea needs **fresh water** and a little patience. The times below are for *loose leaves*;
a bag is ready about a minute sooner.

## What you need

- A pot or a cup with a lid
- Water just off the boil
- 2 g of leaves for each cup

## Steps

1. Warm the pot with hot water, then pour it out
2. Add the leaves and the water
3. Wait, then pour through a strainer

> Water that is still boiling makes green tea bitter. Let it stand for a minute first.

Set a timer from the command line:

\`\`\`sh
sleep 180 && echo "Tea is ready"
\`\`\`

More in the [guide to tea](https://example.com/tea), or press \`Ctrl\` + \`T\` in the app.`;

export const TABLE = `## This week

| Tea | Water | Minutes |
| :-- | :-: | --: |
| Green | 80 °C | 2 |
| Black | 95 °C | 4 |
| Herbal | 100 °C | 5–7 |

- [x] Order green tea
- [x] Clean the pot
- [ ] Try the ~~oolong~~ herbal blend`;

export const COMMENT = `# Thanks!
This worked for me.
One thing: the link in step 2 is broken.

<script>alert('hello')</script>
<img src="x" onerror="alert('hello')">

[Click here](javascript:alert('hello')) to see what I mean.
![A photo of my cup](https://example.com/cup.jpg)`;

/** What somebody is writing in the editor. */
export const NOTE = `Tea for the meeting

- Order **green tea**
- Ask who wants *milk*
- Wash the cups`;
