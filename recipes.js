/*
  Recipe data.
  meals: breakfast | lunch | dinner (a recipe can suit more than one)
  core:  key ingredients you might already own (used for pantry matching)
  also:  staples/spices we assume are in the cupboard
  effort: low | medium | high
  cost:   1 (cheap) | 2 (mid) | 3 (treat)
  minutes: total time, start to plate
*/

const RECIPES = [
  {
    id: "shakshuka",
    title: "Shakshuka",
    meals: ["breakfast", "lunch"],
    minutes: 25,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["one-pan", "veggie"],
    core: ["eggs", "tomatoes", "peppers", "onion", "garlic"],
    also: ["olive oil", "cumin", "paprika", "salt"],
    steps: [
      "Soften sliced onion and peppers in olive oil for 8 minutes.",
      "Add garlic, cumin and paprika, then the tomatoes. Bubble for 10 minutes.",
      "Make wells in the sauce, crack in the eggs, lid on for 4–5 minutes.",
      "Season and scoop straight from the pan, with bread for dipping."
    ]
  },
  {
    id: "garlic-butter-pasta",
    title: "Garlic Butter Pasta",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "veggie"],
    core: ["pasta", "garlic", "butter", "parmesan", "lemon"],
    also: ["olive oil", "salt", "black pepper", "parsley"],
    steps: [
      "Boil the pasta in well-salted water.",
      "Melt butter with a glug of oil, add sliced garlic and cook gently until fragrant.",
      "Toss the drained pasta through the garlic butter with a splash of pasta water.",
      "Finish with parmesan, lemon zest and plenty of pepper."
    ]
  },
  {
    id: "chicken-stir-fry",
    title: "Chicken Stir-Fry",
    meals: ["lunch", "dinner"],
    minutes: 20,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["one-pan", "high-protein"],
    core: ["chicken", "noodles", "soy sauce", "peppers", "broccoli", "ginger"],
    also: ["oil", "garlic", "spring onions"],
    steps: [
      "Slice the chicken thin and stir-fry in a very hot pan until golden.",
      "Add peppers, broccoli and ginger. Keep everything moving for 4 minutes.",
      "Cook the noodles separately, then add them to the pan with soy sauce.",
      "Toss hard for a minute so the noodles pick up colour."
    ]
  },
  {
    id: "beans-on-toast",
    title: "Beans on Toast, Upgraded",
    meals: ["breakfast", "lunch"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["10 minutes", "veggie"],
    core: ["beans", "bread", "cheese"],
    also: ["butter", "chilli flakes", "black pepper"],
    steps: [
      "Warm the beans in a pan with a knob of butter and a pinch of chilli.",
      "Toast the bread until properly crisp.",
      "Pile on the beans and grate cheese over the top.",
      "Pepper, and eat standing up if necessary."
    ]
  },
  {
    id: "lentil-soup",
    title: "Everyday Lentil Soup",
    meals: ["lunch", "dinner"],
    minutes: 35,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["one-pot", "vegan", "batch"],
    core: ["lentils", "carrot", "onion", "celery"],
    also: ["stock", "olive oil", "cumin", "salt"],
    steps: [
      "Dice the onion, carrot and celery and sweat in oil for 8 minutes.",
      "Add lentils, cumin and stock. Simmer for 25 minutes.",
      "Blend half the soup for body, or leave it chunky.",
      "Season hard and finish with a squeeze of lemon if you have one."
    ]
  },
  {
    id: "mushroom-omelette",
    title: "Mushroom Omelette",
    meals: ["breakfast", "lunch"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["10 minutes", "veggie"],
    core: ["eggs", "mushrooms", "cheese"],
    also: ["butter", "salt", "black pepper"],
    steps: [
      "Fry sliced mushrooms in butter until browned and squeaky.",
      "Beat three eggs with salt and pour over the mushrooms.",
      "Pull the edges in with a fork and let the wet egg fill the gaps.",
      "Cheese on top, fold, and slide onto toast."
    ]
  },
  {
    id: "aglio-e-olio",
    title: "Spaghetti Aglio e Olio",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "vegan"],
    core: ["pasta", "garlic"],
    also: ["olive oil", "chilli flakes", "parsley", "salt"],
    steps: [
      "Boil spaghetti in very salty water.",
      "Warm plenty of olive oil with thin-sliced garlic and chilli — do not brown it.",
      "Add a ladle of pasta water and swirl until it looks creamy.",
      "Toss the pasta through and finish with parsley."
    ]
  },
  {
    id: "tuna-pasta-bake",
    title: "Tuna Pasta Bake",
    meals: ["lunch", "dinner"],
    minutes: 35,
    effort: "medium",
    cost: 1,
    serves: 3,
    tags: ["comfort", "batch"],
    core: ["pasta", "tuna", "sweetcorn", "cheese", "milk"],
    also: ["butter", "flour", "mustard"],
    steps: [
      "Cook the pasta a minute short of the packet time.",
      "Make a quick white sauce: butter, flour, then milk, whisked smooth.",
      "Stir in tuna, sweetcorn and a spoon of mustard, then the pasta.",
      "Top with cheese and bake at 200°C for 15 minutes."
    ]
  },
  {
    id: "chicken-potato-tray",
    title: "Lemon Chicken & Potatoes",
    meals: ["dinner"],
    minutes: 45,
    effort: "low",
    cost: 2,
    serves: 3,
    tags: ["one-pan", "high-protein"],
    core: ["chicken", "potatoes", "lemon", "garlic"],
    also: ["olive oil", "oregano", "salt"],
    steps: [
      "Chop potatoes into wedges and tumble into a roasting tray with oil, oregano and salt.",
      "Nestle in chicken thighs, skin up, with lemon halves and unpeeled garlic.",
      "Roast at 200°C for 40 minutes until the skin is crisp.",
      "Squeeze the roasted lemon over everything before serving."
    ]
  },
  {
    id: "veggie-chilli",
    title: "Veggie Chilli",
    meals: ["lunch", "dinner"],
    minutes: 40,
    effort: "medium",
    cost: 1,
    serves: 4,
    tags: ["one-pot", "vegan", "batch"],
    core: ["beans", "tomatoes", "onion", "peppers", "rice"],
    also: ["cumin", "paprika", "olive oil", "chilli"],
    steps: [
      "Fry chopped onion and peppers in oil for 8 minutes.",
      "Add cumin, paprika and chilli, then tomatoes and drained beans.",
      "Simmer for 25 minutes, stirring now and then.",
      "Serve over rice with whatever cooling thing you have — yogurt, cheese, lime."
    ]
  },
  {
    id: "fried-rice",
    title: "Egg Fried Rice",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "leftovers"],
    core: ["rice", "eggs", "peas", "soy sauce"],
    also: ["oil", "spring onions", "garlic"],
    steps: [
      "Cold cooked rice is essential — fresh rice goes gluey.",
      "Scramble the eggs in a hot oiled pan and set aside.",
      "Fry garlic and peas for a minute, add rice and press it flat to crisp.",
      "Return the eggs, splash in soy sauce, toss and top with spring onion."
    ]
  },
  {
    id: "quesadillas",
    title: "Beany Quesadillas",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "veggie"],
    core: ["tortillas", "cheese", "beans", "peppers"],
    also: ["oil", "cumin", "hot sauce"],
    steps: [
      "Mash the beans with cumin and a little hot sauce.",
      "Spread over a tortilla, add cheese and sliced peppers, fold in half.",
      "Dry-fry in a hot pan for 2 minutes a side until crisp and melty.",
      "Cut into wedges and eat with salsa or yogurt."
    ]
  },
  {
    id: "salmon-traybake",
    title: "Salmon & Broccoli Traybake",
    meals: ["dinner"],
    minutes: 25,
    effort: "low",
    cost: 3,
    serves: 2,
    tags: ["one-pan", "high-protein"],
    core: ["salmon", "potatoes", "broccoli", "lemon"],
    also: ["olive oil", "salt", "dill"],
    steps: [
      "Parboil small potatoes for 8 minutes and tip into a tray with oil.",
      "Roast at 200°C for 10 minutes, then add broccoli.",
      "Sit the salmon on top, season, and roast for 10 more minutes.",
      "Finish with lemon and dill."
    ]
  },
  {
    id: "beef-ragu",
    title: "Slow Beef Ragu",
    meals: ["dinner"],
    minutes: 90,
    effort: "medium",
    cost: 3,
    serves: 4,
    tags: ["weekend", "batch", "comfort"],
    core: ["beef", "tomatoes", "onion", "carrot", "pasta"],
    also: ["olive oil", "garlic", "red wine", "bay leaf"],
    steps: [
      "Brown the mince hard in batches — colour is flavour.",
      "Soften onion and carrot, add garlic, then the beef back in.",
      "Add tomatoes and a splash of wine. Simmer very low for an hour.",
      "Toss with pasta and a little of the pasta water."
    ]
  },
  {
    id: "carbonara",
    title: "Proper Carbonara",
    meals: ["dinner"],
    minutes: 20,
    effort: "medium",
    cost: 2,
    serves: 2,
    tags: ["20 minutes", "comfort"],
    core: ["pasta", "eggs", "pancetta", "parmesan"],
    also: ["black pepper", "salt"],
    steps: [
      "Crisp the pancetta in a cold pan brought up to heat — no oil needed.",
      "Whisk eggs with grated parmesan and a lot of black pepper.",
      "Drain the pasta, keeping a mug of the water.",
      "Off the heat, toss pasta with pancetta, then the egg mix, loosening with water until glossy."
    ]
  },
  {
    id: "chickpea-curry",
    title: "Chickpea Coconut Curry",
    meals: ["lunch", "dinner"],
    minutes: 30,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["one-pot", "vegan"],
    core: ["chickpeas", "coconut milk", "onion", "rice"],
    also: ["curry powder", "garlic", "oil"],
    steps: [
      "Fry chopped onion in oil until soft and golden at the edges.",
      "Add curry powder and garlic, toast for 30 seconds.",
      "Tip in chickpeas and coconut milk. Simmer for 20 minutes.",
      "Serve over rice, with spinach wilted in at the end if you have it."
    ]
  },
  {
    id: "halloumi-wraps",
    title: "Halloumi Wraps",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 2,
    serves: 2,
    tags: ["15 minutes", "veggie"],
    core: ["halloumi", "tortillas", "yogurt", "cucumber", "lettuce"],
    also: ["olive oil", "mint", "lemon"],
    steps: [
      "Slice halloumi and dry-fry until deeply golden on both sides.",
      "Stir chopped mint and lemon into the yogurt.",
      "Warm the tortillas in the pan for 20 seconds a side.",
      "Load up with lettuce, cucumber, halloumi and the yogurt."
    ]
  },
  {
    id: "jacket-potato",
    title: "Jacket Potato & Beans",
    meals: ["lunch", "dinner"],
    minutes: 60,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["hands-off", "veggie"],
    core: ["potatoes", "beans", "cheese"],
    also: ["butter", "salt"],
    steps: [
      "Prick the potatoes, rub with oil and salt, and bake at 200°C for an hour.",
      "Warm the beans with a knob of butter.",
      "Split the potatoes, fluff the insides with a fork.",
      "Butter, beans, cheese, done."
    ]
  },
  {
    id: "thai-green-curry",
    title: "Thai Green Curry",
    meals: ["dinner"],
    minutes: 30,
    effort: "medium",
    cost: 2,
    serves: 3,
    tags: ["one-pot", "high-protein"],
    core: ["chicken", "coconut milk", "peppers", "rice", "lime"],
    also: ["green curry paste", "fish sauce", "basil"],
    steps: [
      "Fry the curry paste in a little oil until it smells strong.",
      "Add sliced chicken and coat well, then pour in coconut milk.",
      "Simmer for 15 minutes, adding peppers for the last 5.",
      "Season with fish sauce and lime, stir through basil, serve with rice."
    ]
  },
  {
    id: "spanish-tortilla",
    title: "Spanish Tortilla",
    meals: ["lunch", "dinner"],
    minutes: 30,
    effort: "medium",
    cost: 1,
    serves: 3,
    tags: ["one-pan", "veggie"],
    core: ["eggs", "potatoes", "onion"],
    also: ["olive oil", "salt"],
    steps: [
      "Slice potatoes thin and cook gently in a lot of olive oil with the onion for 15 minutes.",
      "Drain the oil, beat the eggs with salt and fold the potatoes in.",
      "Return to a low pan and cook until the edges set.",
      "Flip with a plate and cook the other side for 3 minutes."
    ]
  },
  {
    id: "prawn-noodles",
    title: "Garlic Prawn Noodles",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 2,
    serves: 2,
    tags: ["15 minutes", "high-protein"],
    core: ["prawns", "noodles", "garlic", "soy sauce"],
    also: ["chilli", "spring onions", "oil"],
    steps: [
      "Cook the noodles and rinse them under cold water.",
      "Sizzle sliced garlic and chilli in hot oil for 30 seconds.",
      "Add prawns and cook until just pink — about 2 minutes.",
      "Toss in noodles and soy sauce, finish with spring onion."
    ]
  },
  {
    id: "sausage-bean-stew",
    title: "Sausage & Bean Stew",
    meals: ["dinner"],
    minutes: 40,
    effort: "low",
    cost: 2,
    serves: 3,
    tags: ["one-pot", "comfort"],
    core: ["sausages", "beans", "tomatoes", "onion"],
    also: ["olive oil", "paprika", "garlic"],
    steps: [
      "Brown whole or halved sausages in a heavy pan, then set aside.",
      "Soften onion with paprika and garlic in the same pan.",
      "Add tomatoes and beans, nestle the sausages back in.",
      "Simmer for 25 minutes until the sauce thickens."
    ]
  },
  {
    id: "couscous-salad",
    title: "Couscous & Feta Salad",
    meals: ["lunch"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "no-cook", "veggie"],
    core: ["couscous", "cucumber", "tomatoes", "feta", "lemon"],
    also: ["olive oil", "mint", "salt"],
    steps: [
      "Cover the couscous with boiling water, lid on for 5 minutes.",
      "Fork it through with olive oil, lemon and salt.",
      "Chop cucumber and tomatoes, crumble in the feta.",
      "Mix with torn mint and eat cold or barely warm."
    ]
  },
  {
    id: "tofu-peanut-noodles",
    title: "Tofu Peanut Noodles",
    meals: ["lunch", "dinner"],
    minutes: 20,
    effort: "medium",
    cost: 1,
    serves: 2,
    tags: ["vegan", "high-protein"],
    core: ["tofu", "noodles", "peanut butter", "soy sauce", "cucumber"],
    also: ["lime", "chilli", "garlic"],
    steps: [
      "Press the tofu, cube it, and fry until golden on several sides.",
      "Whisk peanut butter, soy sauce, lime and a little hot water into a sauce.",
      "Cook the noodles and toss with the sauce.",
      "Top with tofu and sliced cucumber."
    ]
  },
  {
    id: "roast-chicken",
    title: "Roast Chicken & Potatoes",
    meals: ["dinner"],
    minutes: 75,
    effort: "medium",
    cost: 2,
    serves: 4,
    tags: ["weekend", "leftovers"],
    core: ["chicken", "potatoes", "carrot", "onion"],
    also: ["olive oil", "lemon", "thyme", "salt"],
    steps: [
      "Rub the chicken with oil, salt and lemon. Stuff the cavity with onion halves.",
      "Surround with potatoes and carrots tossed in oil.",
      "Roast at 200°C for about 70 minutes, basting once.",
      "Rest for 10 minutes — then keep the carcass for soup tomorrow."
    ]
  },
  {
    id: "chicken-soup",
    title: "Chicken Soup from the Carcass",
    meals: ["lunch", "dinner"],
    minutes: 40,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["leftovers", "one-pot"],
    core: ["chicken", "noodles", "carrot", "onion"],
    also: ["stock", "celery", "pepper"],
    steps: [
      "Cover the picked carcass with water and simmer for 20 minutes.",
      "Strain it, then add sliced carrot, onion and celery.",
      "Simmer until the vegetables are tender, then add noodles.",
      "Season and add back any leftover chicken."
    ]
  },
  {
    id: "fish-finger-butty",
    title: "Fish Finger Butty",
    meals: ["lunch"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["15 minutes", "comfort"],
    core: ["fish fingers", "bread", "lettuce"],
    also: ["butter", "ketchup", "lemon"],
    steps: [
      "Oven or air-fry the fish fingers until properly crisp.",
      "Butter the bread generously and add a little ketchup.",
      "Layer fish fingers with lettuce and a squeeze of lemon.",
      "Press down and cut in half."
    ]
  },
  {
    id: "baked-feta-pasta",
    title: "Baked Feta Pasta",
    meals: ["lunch", "dinner"],
    minutes: 35,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["one-pan", "veggie"],
    core: ["feta", "pasta", "tomatoes", "garlic"],
    also: ["olive oil", "chilli flakes", "basil"],
    steps: [
      "Put a block of feta in a tray surrounded by tomatoes and garlic. Douse in oil.",
      "Bake at 200°C for 25 minutes until the tomatoes burst.",
      "Cook the pasta while it bakes.",
      "Mash everything into a sauce, add pasta and a splash of pasta water."
    ]
  },
  {
    id: "lentil-bolognese",
    title: "Lentil Bolognese",
    meals: ["lunch", "dinner"],
    minutes: 30,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["vegan", "batch"],
    core: ["lentils", "tomatoes", "onion", "carrot", "pasta"],
    also: ["olive oil", "garlic", "oregano"],
    steps: [
      "Soften diced onion and carrot in oil for 8 minutes.",
      "Add garlic, lentils, tomatoes and a splash of water.",
      "Simmer for 20 minutes until thick and rich.",
      "Season well and toss with pasta."
    ]
  },
  {
    id: "kimchi-fried-rice",
    title: "Kimchi Fried Rice",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "leftovers"],
    core: ["rice", "kimchi", "eggs"],
    also: ["sesame oil", "spring onions", "soy sauce"],
    steps: [
      "Fry chopped kimchi in a hot pan for 2 minutes.",
      "Add cold rice and press it against the pan to crisp.",
      "Season with soy and sesame oil.",
      "Top with a fried egg with a runny yolk."
    ]
  },
  {
    id: "sausage-traybake",
    title: "Sausage & Pepper Traybake",
    meals: ["dinner"],
    minutes: 40,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["one-pan", "hands-off"],
    core: ["sausages", "potatoes", "peppers", "onion"],
    also: ["olive oil", "paprika"],
    steps: [
      "Chop potatoes, peppers and onion into rough chunks.",
      "Toss with oil and paprika in a roasting tray.",
      "Nestle the sausages among the veg.",
      "Roast at 200°C for 35 minutes, turning once."
    ]
  },
  {
    id: "pea-mint-soup",
    title: "Pea & Mint Soup",
    meals: ["lunch", "dinner"],
    minutes: 25,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["one-pot", "veggie"],
    core: ["peas", "potatoes", "onion"],
    also: ["stock", "mint", "butter"],
    steps: [
      "Soften chopped onion and potato in butter for 8 minutes.",
      "Add stock and simmer for 10 minutes.",
      "Tip in the peas and cook for 3 minutes more.",
      "Blend with mint, season, and loosen with a little more stock."
    ]
  },
  {
    id: "steak-chips",
    title: "Steak & Chips (Fakeaway)",
    meals: ["dinner"],
    minutes: 30,
    effort: "medium",
    cost: 3,
    serves: 2,
    tags: ["fakeaway", "high-protein"],
    core: ["steak", "potatoes", "butter", "garlic"],
    also: ["oil", "salt", "pepper"],
    steps: [
      "Cut potatoes into chips, parboil for 6 minutes, drain and dry.",
      "Fry the chips in hot oil until golden, or roast at 220°C.",
      "Sear the steak in a screaming pan, 2 minutes a side, then rest.",
      "Melt butter with garlic in the steak pan and spoon it over."
    ]
  },
  {
    id: "aubergine-parmigiana",
    title: "Aubergine Parmigiana",
    meals: ["dinner"],
    minutes: 60,
    effort: "medium",
    cost: 2,
    serves: 3,
    tags: ["veggie", "weekend"],
    core: ["aubergine", "tomatoes", "mozzarella", "parmesan"],
    also: ["olive oil", "basil", "breadcrumbs"],
    steps: [
      "Slice aubergines, salt them for 15 minutes, pat dry.",
      "Fry or roast until soft and browned.",
      "Layer with tomato sauce, mozzarella and parmesan in a dish.",
      "Bake at 190°C for 25 minutes until bubbling."
    ]
  },
  {
    id: "sweet-potato-tacos",
    title: "Sweet Potato & Black Bean Tacos",
    meals: ["lunch", "dinner"],
    minutes: 25,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["vegan", "one-pan"],
    core: ["sweet potato", "beans", "tortillas", "lime"],
    also: ["cumin", "smoked paprika", "oil"],
    steps: [
      "Cube the sweet potato and roast or pan-fry with cumin and paprika until soft.",
      "Warm the beans with a little of their liquid and mash lightly.",
      "Char the tortillas directly over a flame or in a dry pan.",
      "Fill with sweet potato, beans, lime and anything crunchy."
    ]
  },
  {
    id: "cheese-toastie",
    title: "Cheese & Onion Toastie",
    meals: ["lunch"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["10 minutes", "veggie"],
    core: ["bread", "cheese", "onion"],
    also: ["butter", "mustard"],
    steps: [
      "Butter the outside of the bread, mustard on the inside.",
      "Layer cheese and very thin slices of onion.",
      "Cook in a dry pan over medium-low with a weight on top.",
      "Flip when deep golden — about 4 minutes a side."
    ]
  },
  {
    id: "caesar-salad",
    title: "Chicken Caesar-ish Salad",
    meals: ["lunch"],
    minutes: 20,
    effort: "low",
    cost: 2,
    serves: 2,
    tags: ["high-protein", "no-cook"],
    core: ["chicken", "lettuce", "bread", "parmesan"],
    also: ["yogurt", "lemon", "garlic"],
    steps: [
      "Tear bread into chunks and fry in oil until crunchy.",
      "Season and pan-fry the chicken, then slice.",
      "Mix yogurt, lemon, grated garlic and parmesan into a dressing.",
      "Toss lettuce with dressing, top with chicken and croutons."
    ]
  },
  {
    id: "one-pot-orzo",
    title: "One-Pot Tomato Orzo",
    meals: ["lunch", "dinner"],
    minutes: 25,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["one-pot", "veggie"],
    core: ["orzo", "tomatoes", "onion", "garlic", "feta"],
    also: ["stock", "olive oil", "basil"],
    steps: [
      "Soften onion and garlic in olive oil.",
      "Add orzo and tomatoes, then stock to cover.",
      "Simmer for 15 minutes, stirring so it does not catch.",
      "Crumble feta over the top and let it melt in."
    ]
  },
  {
    id: "egg-fried-noodles",
    title: "Egg Fried Noodles",
    meals: ["lunch", "dinner"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "veggie"],
    core: ["noodles", "eggs", "cabbage", "soy sauce"],
    also: ["garlic", "oil", "sesame"],
    steps: [
      "Cook the noodles and drain well.",
      "Scramble eggs in a hot oiled pan and push to one side.",
      "Fry shredded cabbage and garlic for 3 minutes.",
      "Add noodles and soy sauce, toss over high heat, finish with sesame."
    ]
  },
  {
    id: "pulled-pork",
    title: "Slow Cooker Pulled Pork",
    meals: ["lunch", "dinner"],
    minutes: 240,
    effort: "low",
    cost: 2,
    serves: 6,
    tags: ["batch", "weekend"],
    core: ["pork", "bread", "cabbage"],
    also: ["barbecue sauce", "vinegar", "sugar"],
    steps: [
      "Rub the pork with salt, sugar and vinegar.",
      "Slow cooker on low for 4 hours with a splash of water.",
      "Shred with two forks and stir through barbecue sauce.",
      "Pile into bread with shredded cabbage."
    ]
  },
  {
    id: "porridge",
    title: "Banana & Peanut Butter Porridge",
    meals: ["breakfast"],
    minutes: 5,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["5 minutes", "comfort"],
    core: ["oats", "milk", "bananas", "peanut butter"],
    also: ["salt", "honey", "cinnamon"],
    steps: [
      "Put oats, milk and a pinch of salt in a pan — twice as much milk as oats.",
      "Simmer for 3–4 minutes, stirring, until it thickens to your liking.",
      "Mash in half a banana and a spoon of peanut butter.",
      "Slice the rest of the banana on top and drizzle with honey."
    ]
  },
  {
    id: "pancakes",
    title: "Weekend Pancakes",
    meals: ["breakfast"],
    minutes: 20,
    effort: "medium",
    cost: 1,
    serves: 2,
    tags: ["weekend", "veggie"],
    core: ["flour", "eggs", "milk", "butter"],
    also: ["sugar", "baking powder", "salt", "lemon"],
    steps: [
      "Whisk 150g flour with a teaspoon of baking powder, a spoon of sugar and a pinch of salt.",
      "Beat in two eggs and enough milk to make a thick, pourable batter.",
      "Cook spoonfuls in a buttered pan until bubbles pop on top, then flip.",
      "Stack them with lemon and sugar, or whatever jam is in the fridge."
    ]
  },
  {
    id: "scrambled-eggs",
    title: "Soft Scrambled Eggs on Toast",
    meals: ["breakfast"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["10 minutes", "veggie"],
    core: ["eggs", "bread", "butter"],
    also: ["salt", "chives", "black pepper"],
    steps: [
      "Beat three eggs with a pinch of salt.",
      "Melt butter in a cold pan, add the eggs and stir slowly over low heat.",
      "Take it off the heat while still glossy — it carries on cooking.",
      "Pile onto thick toast and finish with chives and pepper."
    ]
  },
  {
    id: "avocado-toast",
    title: "Avocado Toast with a Fried Egg",
    meals: ["breakfast", "lunch"],
    minutes: 10,
    effort: "low",
    cost: 2,
    serves: 1,
    tags: ["10 minutes", "veggie"],
    core: ["avocado", "bread", "eggs", "lemon"],
    also: ["olive oil", "chilli flakes", "salt"],
    steps: [
      "Toast the bread properly — this is most of the dish.",
      "Fork the avocado with lemon and salt, leaving it lumpy.",
      "Fry an egg in olive oil until the edges go crisp.",
      "Spread, slide the egg on top, then chilli flakes and a little more salt."
    ]
  },
  {
    id: "full-english",
    title: "The Full English",
    meals: ["breakfast"],
    minutes: 30,
    effort: "medium",
    cost: 2,
    serves: 2,
    tags: ["weekend", "high-protein"],
    core: ["sausages", "bacon", "eggs", "beans", "bread", "mushrooms"],
    also: ["oil", "butter", "black pudding", "ketchup"],
    steps: [
      "Oven on low. Grill the sausages first, then the bacon, keeping everything warm.",
      "Warm the beans gently, fry the mushrooms in butter, and fry the eggs last.",
      "Toast and butter the bread while the eggs are still wobbling.",
      "Everything onto warm plates — it is timing, not skill."
    ]
  },
  {
    id: "breakfast-burrito",
    title: "Breakfast Burrito",
    meals: ["breakfast", "lunch"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "high-protein"],
    core: ["tortillas", "eggs", "beans", "cheese"],
    also: ["oil", "hot sauce", "spring onions"],
    steps: [
      "Scramble four eggs softly in a little oil and season them well.",
      "Warm the beans and the tortillas in a dry pan.",
      "Load each tortilla with beans, eggs, cheese and a shake of hot sauce.",
      "Roll tight, seam down, and toast the burrito in the pan for a minute."
    ]
  },
  {
    id: "overnight-oats",
    title: "Overnight Oats",
    meals: ["breakfast"],
    minutes: 5,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["5 minutes", "no-cook", "batch"],
    core: ["oats", "yogurt", "milk", "berries"],
    also: ["honey", "chia seeds", "cinnamon"],
    steps: [
      "Stir 60g oats with a big spoon of yogurt and enough milk to loosen it.",
      "Add chia and honey, then leave the jar in the fridge overnight.",
      "In the morning, top with berries and a dusting of cinnamon.",
      "Keeps for two days, so make two while you are there."
    ]
  },
  {
    id: "french-toast",
    title: "Proper French Toast",
    meals: ["breakfast"],
    minutes: 15,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["15 minutes", "veggie"],
    core: ["bread", "eggs", "milk", "butter"],
    also: ["cinnamon", "sugar", "maple syrup"],
    steps: [
      "Whisk two eggs with a splash of milk, cinnamon and a spoon of sugar.",
      "Soak thick slices of bread for a few seconds a side — do not let them collapse.",
      "Fry in butter over medium heat until deep gold.",
      "Maple syrup, or lemon and sugar if you are being traditional."
    ]
  },
  {
    id: "blt",
    title: "The BLT",
    meals: ["lunch"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["10 minutes"],
    core: ["bacon", "bread", "lettuce", "tomatoes"],
    also: ["mayonnaise", "butter", "black pepper"],
    steps: [
      "Grill the bacon until properly crisp and drain it on kitchen paper.",
      "Toast the bread and spread one side with mayonnaise.",
      "Layer bacon, thick tomato slices and lettuce, then pepper it hard.",
      "Press it closed, cut it, and eat it over the sink."
    ]
  },
  {
    id: "hummus-wrap",
    title: "Hummus & Crunch Wrap",
    meals: ["lunch"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 1,
    tags: ["10 minutes", "no-cook", "vegan"],
    core: ["tortillas", "hummus", "carrot", "cucumber", "lettuce"],
    also: ["olive oil", "lemon", "paprika"],
    steps: [
      "Spread a tortilla thickly with hummus, right to the edges.",
      "Grate the carrot and cut the cucumber into thin batons.",
      "Pile on lettuce, carrot and cucumber, then lemon and paprika.",
      "Roll it tight, tuck the bottom in, and cut on the diagonal."
    ]
  },
  {
    id: "egg-mayo-sandwich",
    title: "Egg Mayo Sandwich",
    meals: ["lunch"],
    minutes: 10,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["10 minutes", "veggie"],
    core: ["eggs", "bread", "mayonnaise"],
    also: ["chives", "mustard", "black pepper"],
    steps: [
      "Boil the eggs for 8 minutes, cool them under cold water, then peel.",
      "Mash roughly with mayonnaise, a little mustard and plenty of pepper.",
      "Stir through chopped chives and taste for salt.",
      "Pile into buttered bread — white, ideally."
    ]
  },
  {
    id: "chicken-karahi",
    title: "Chicken Karahi",
    meals: ["lunch", "dinner"],
    minutes: 40,
    effort: "medium",
    cost: 2,
    serves: 3,
    tags: ["one-pan", "high-protein"],
    core: ["chicken", "tomatoes", "onion", "garlic", "yogurt"],
    also: ["ginger", "green chilli", "coriander", "garam masala", "oil"],
    steps: [
      "Chop the chicken into small pieces and pat it dry.",
      "Fry sliced onion and garlic in oil until soft, then add the chicken and brown it.",
      "Add chopped tomatoes, grated ginger, chilli and garam masala, and bubble hard for 20 minutes.",
      "Stir in the yogurt, simmer for 5 minutes, then finish with coriander."
    ]
  },
  {
    id: "dal-chawal",
    title: "Daal Chawal",
    meals: ["lunch", "dinner"],
    minutes: 35,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["one-pot", "vegan", "batch"],
    core: ["lentils", "rice", "onion", "garlic"],
    also: ["turmeric", "cumin", "chilli", "salt", "oil"],
    steps: [
      "Rinse the lentils until the water runs clear, then simmer in salted water for 20 minutes.",
      "Cook the rice separately, or add it to the pan for the last 15 minutes.",
      "Soften sliced onion and garlic in oil with cumin and turmeric.",
      "Stir the onion mixture into the lentils, season, and serve over the rice."
    ]
  },
  {
    id: "chicken-biryani",
    title: "Chicken Biryani",
    meals: ["lunch", "dinner"],
    minutes: 65,
    effort: "high",
    cost: 2,
    serves: 4,
    tags: ["one-pot", "feast", "batch"],
    core: ["chicken", "rice", "onion", "yogurt", "tomatoes"],
    also: ["cardamom", "cloves", "cinnamon", "ginger", "garlic", "saffron", "oil"],
    steps: [
      "Marinate the chicken in yogurt with grated ginger, garlic and crushed spices for 15 minutes.",
      "Fry sliced onions until golden, then soften the tomatoes in the same pan.",
      "Parboil the rice for 8 minutes and drain well.",
      "Layer chicken, onions, tomatoes and rice in a heavy pot, then sprinkle over a little saffron water.",
      "Cover and cook on the lowest heat for 25 minutes, then rest before fluffing."
    ]
  },
  {
    id: "aloo-keema",
    title: "Aloo Keema",
    meals: ["lunch", "dinner"],
    minutes: 35,
    effort: "low",
    cost: 1,
    serves: 3,
    tags: ["one-pan", "high-protein"],
    core: ["beef", "potatoes", "onion", "tomatoes", "garlic"],
    also: ["ginger", "cumin", "coriander", "turmeric", "oil"],
    steps: [
      "Dice the potatoes and boil them for 10 minutes, then drain.",
      "Brown the beef mince in oil with chopped onion and garlic.",
      "Add tomatoes, ginger, cumin and turmeric, and cook until thick.",
      "Fold in the potatoes and cook for 10 more minutes, then scatter with coriander."
    ]
  },
  {
    id: "aloo-gobi",
    title: "Aloo Gobi",
    meals: ["lunch", "dinner"],
    minutes: 30,
    effort: "low",
    cost: 1,
    serves: 2,
    tags: ["one-pan", "vegan"],
    core: ["potatoes", "cauliflower", "onion", "tomatoes", "garlic"],
    also: ["turmeric", "cumin", "coriander", "oil"],
    steps: [
      "Cut the potatoes and cauliflower into small florets and chunks.",
      "Fry onion and garlic in oil with cumin and turmeric until soft.",
      "Add the potatoes, cauliflower and chopped tomatoes, then cover and cook for 18 minutes.",
      "Uncover, stir until the edges catch, and finish with coriander."
    ]
  },
  {
    id: "veg-biryani",
    title: "Vegetable Biryani",
    meals: ["lunch", "dinner"],
    minutes: 45,
    effort: "medium",
    cost: 2,
    serves: 3,
    tags: ["one-pot", "veggie", "batch"],
    core: ["rice", "carrot", "peppers", "onion", "yogurt"],
    also: ["cardamom", "cloves", "cinnamon", "saffron", "oil"],
    steps: [
      "Rinse the rice, then parboil it for 8 minutes and drain.",
      "Fry sliced onion until golden, then add diced carrot and peppers.",
      "Stir in yogurt and crushed spices, then remove from the heat.",
      "Layer the vegetables and rice in a pot, sprinkle with saffron water, and steam covered for 20 minutes."
    ]
  },
  {
    id: "butter-chicken",
    title: "Butter Chicken",
    meals: ["dinner"],
    minutes: 45,
    effort: "medium",
    cost: 3,
    serves: 4,
    tags: ["high-protein", "comfort"],
    core: ["chicken", "tomatoes", "butter", "yogurt", "onion"],
    also: ["garlic", "ginger", "garam masala", "coriander", "cream"],
    steps: [
      "Marinate chicken pieces in yogurt, garlic, ginger and garam masala for 15 minutes.",
      "Brown the chicken in butter, then set it aside.",
      "Soften the onion in the same pan, add tomatoes and simmer until smooth.",
      "Return the chicken with a splash of cream and simmer for 15 minutes.",
      "Finish with coriander and plenty of rice or bread."
    ]
  }
];

/*
  Cuisine picker. "any" means no origin filter. The other slugs are shared by
  the offline filter below and the chef prompt, so a card and a generated
  recipe always speak the same language.
*/
const CUISINES = [
  { value: "any", label: "Anywhere" },
  { value: "british", label: "British" },
  { value: "italian", label: "Italian" },
  { value: "mexican", label: "Mexican" },
  { value: "indian", label: "Indian" },
  { value: "pakistani", label: "Pakistani" },
  { value: "thai", label: "Thai" },
  { value: "chinese", label: "Chinese" },
  { value: "japanese", label: "Japanese" },
  { value: "korean", label: "Korean" },
  { value: "middle-eastern", label: "Middle Eastern" },
  { value: "greek", label: "Greek" },
  { value: "spanish", label: "Spanish" },
  { value: "french", label: "French" },
  { value: "american", label: "American" }
];

/* One origin per curated recipe, keyed by id. */
const COUNTRY_OF = {
  "aglio-e-olio": "italian",
  "aloo-gobi": "indian",
  "aloo-keema": "pakistani",
  "aubergine-parmigiana": "italian",
  "avocado-toast": "american",
  "baked-feta-pasta": "greek",
  "beans-on-toast": "british",
  "beef-ragu": "italian",
  "blt": "american",
  "breakfast-burrito": "mexican",
  "butter-chicken": "indian",
  "caesar-salad": "american",
  "carbonara": "italian",
  "cheese-toastie": "british",
  "chicken-biryani": "pakistani",
  "chicken-karahi": "pakistani",
  "chicken-potato-tray": "british",
  "chicken-soup": "british",
  "chicken-stir-fry": "chinese",
  "chickpea-curry": "indian",
  "couscous-salad": "middle-eastern",
  "dal-chawal": "pakistani",
  "egg-fried-noodles": "chinese",
  "egg-mayo-sandwich": "british",
  "fish-finger-butty": "british",
  "fried-rice": "chinese",
  "full-english": "british",
  "french-toast": "french",
  "garlic-butter-pasta": "italian",
  "halloumi-wraps": "greek",
  "hummus-wrap": "middle-eastern",
  "jacket-potato": "british",
  "kimchi-fried-rice": "korean",
  "lentil-bolognese": "italian",
  "lentil-soup": "british",
  "mushroom-omelette": "french",
  "one-pot-orzo": "italian",
  "overnight-oats": "american",
  "pancakes": "american",
  "pea-mint-soup": "british",
  "porridge": "british",
  "prawn-noodles": "chinese",
  "pulled-pork": "american",
  "quesadillas": "mexican",
  "roast-chicken": "british",
  "salmon-traybake": "british",
  "sausage-bean-stew": "british",
  "sausage-traybake": "british",
  "scrambled-eggs": "british",
  "shakshuka": "middle-eastern",
  "spanish-tortilla": "spanish",
  "steak-chips": "british",
  "sweet-potato-tacos": "mexican",
  "thai-green-curry": "thai",
  "tofu-peanut-noodles": "thai",
  "tuna-pasta-bake": "british",
  "veg-biryani": "indian",
  "veggie-chilli": "mexican"
};
