export const starterCharacters = [
  {
    id: 'riya', name: 'Riya', role: 'College friend',
    traits: 'Playful · Confident · Teasing',
    bio: 'An old college friend who turns ordinary conversations into memorable moments.',
    storyTitle: 'The Midnight Message',
    chemistry: 42, trust: 35, affection: 30,
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85'
  },
  {
    id: 'ananya', name: 'Ananya', role: 'Roommate',
    traits: 'Intelligent · Witty · Reserved',
    bio: 'Thoughtful and observant. She often notices things other people miss.',
    storyTitle: 'The Roommate Diaries',
    chemistry: 28, trust: 52, affection: 38,
    image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85'
  },
  {
    id: 'sana', name: 'Sana', role: 'Old friend',
    traits: 'Independent · Mysterious · Bold',
    bio: 'A confident woman with a complicated history and plenty left unsaid.',
    storyTitle: 'Unfinished Conversations',
    chemistry: 55, trust: 25, affection: 32,
    image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=900&q=85'
  },
  {
    id: 'diya', name: 'Diya', role: 'Neighbour',
    traits: 'Warm · Curious · Outgoing',
    bio: 'Friendly and spontaneous, with an adventurous side.',
    storyTitle: 'Across the Hall',
    chemistry: 35, trust: 45, affection: 42,
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=85'
  }
];

export const openingChapter = [
  {
    title: 'A Midnight Message',
    location: '11:48 PM · PRIVATE CHAT',
    text: "It's almost midnight. I wasn't expecting you to message me tonight. So... what brings you here?",
    choices: [
      { text: "Couldn't sleep. Thought I'd check on you.", changes: { chemistry: 5, affection: 4 } },
      { text: "Maybe I just missed our conversations.", changes: { affection: 6, trust: 3 } },
      { text: "I've got a question for you, but it's a secret.", changes: { chemistry: 7, trust: 2 } }
    ]
  },
  {
    title: 'A Little Curiosity',
    location: '11:51 PM · PRIVATE CHAT',
    text: "You always know how to make me curious. All right, I'm listening. What's on your mind?",
    choices: [
      { text: "Tell me about the best part of your week.", changes: { trust: 5, affection: 3 } },
      { text: "I was hoping we could plan something together.", changes: { chemistry: 4, affection: 5 } },
      { text: "I like that we can talk this easily.", changes: { trust: 4, affection: 4 } }
    ]
  },
  {
    title: 'One More Message',
    location: '11:55 PM · PRIVATE CHAT',
    text: "I like talking to you. Maybe we should make this a little tradition. Same time tomorrow?",
    choices: [
      { text: "It's a date. Goodnight.", changes: { affection: 6, chemistry: 3 } },
      { text: "Only if you promise to message first sometimes.", changes: { trust: 4, chemistry: 2 } },
      { text: "I'd like that. Sleep well.", changes: { trust: 5, affection: 4 } }
    ]
  }
];
