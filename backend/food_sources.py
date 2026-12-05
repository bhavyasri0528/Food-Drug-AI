"""Everyday-food mapping for well-known dietary compounds.

Curated, conservative list: only include a food when the compound is a
characteristic constituent of it. Queried by resolved compound name
(case-insensitive). Anything not listed returns [] and the UI falls back
to the FooDB deep-link.
"""

FOUND_IN = {
    'quercetin': ['onions', 'kale', 'black tea', 'apples'],
    'naringin': ['grapefruit', 'pomelo'],
    'naringenin': ['grapefruit', 'tomatoes'],
    'bergamottin': ['grapefruit'],
    'bergapten': ['grapefruit', 'parsnip'],
    'berberine': ['barberry', 'goldenseal'],
    'caffeine': ['coffee', 'black tea', 'cacao'],
    'ascorbic acid': ['citrus fruits', 'bell peppers', 'kiwi'],
    'calcium': ['dairy', 'kale', 'fortified foods'],
    'glucose': ['honey', 'fruits'],
    'oleic acid': ['olive oil', 'avocados'],
    'ethanol': ['alcoholic drinks'],
    'phytonadione': ['spinach', 'kale', 'leafy greens'],
    'tocopherol': ['nuts', 'seeds', 'vegetable oils'],
    'kaempferol': ['kale', 'beans', 'tea'],
    'apigenin': ['parsley', 'chamomile', 'celery'],
    'curcumin': ['turmeric'],
    'piperine': ['black pepper'],
    'capsaicin': ['chili peppers'],
    'resveratrol': ['grapes', 'red wine', 'peanuts'],
    'gingerol': ['ginger'],
    'epigallocatechin-3-gallate': ['green tea'],
    'lycopene': ['tomatoes', 'watermelon'],
    'allicin': ['garlic'],
    'sulforaphane': ['broccoli'],
    'hyperforin': ["St. John's wort"],
}


def found_in(name):
    if not name:
        return []
    return list(FOUND_IN.get(str(name).strip().casefold(), []))
