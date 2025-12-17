// data/pool.js

const ARTICLES = [
  {
    id: 1,
    text: "Columbia was born in Nordkalai, where she was once revered by the local people as the Moon Goddess. The crescent statues scattered across Nordkalai were all carved in her likeness from those days. For reasons now unknown, she has left the Fatui and taken temporary refuge in the 'Silver Moon Court' near Hixi Island, becoming a wanted target of the organization she once served.",
    author: "Traditional",
    difficulty: "Easy"
},

  {
    id: 2,
    text: "Skirk, the enigmatic swordswoman of the Abyss, is a proud and solitary girl dwelling in the darkest reaches of the cosmos. She claims to be the disciple of Surtloki—one of Khaenri'ah’s Five Sinners known as the ‘Knight of Utter Malevolence’—and is also the master of the Fatui Harbinger, Tartaglia. Trained by Surtloki since childhood, Skirk has never returned to the surface, and her understanding of the world differs greatly from that of ordinary people. As a result, she developed a disdain for speaking with the weak, believing that only those strong enough deserve to converse with her as equals.",
    author: "William Shakespeare",
    difficulty: "Medium"
},
{
  id: 3,
  text: "Furina de Fontaine, known by her divine name Focalors. As the last Hydro Archon of the Seven, she once ruled the nation of Fontaine and was adored by its people. Once standing high upon the opera stage as a god observing all, she has now stepped down to walk among mortals. Though she no longer “plays the role of a deity,” many in the Court of Fontaine still idolize her, and her lively, theatrical nature remains unchanged. Her divine life may have ended, but her life as a human has only just begun.",
  author: "Winston Churchill",
  difficulty: "Hard"
},

{
  id: 4,
  text: "Yae Miko, the head shrine maiden of the Grand Narukami Shrine and heir to the kitsune bloodline, is both a companion to the Raiden Shogun and the formidable chief editor of the light-novel publisher Yae Publishing House. With her many identities and her fox-like cunning, her true thoughts and nature remain forever beyond the understanding of ordinary mortals.",
  author: "Albert Einstein",
  difficulty: "Medium"
},
{
  id: 5,
  text: "Kamisato Ayaka, the eldest daughter of the Kamisato Clan of Inazuma’s Yashiro Commission, is known for her elegance, wisdom, and steadfast resolve. Sincere and courteous in all she does, she is deeply cherished by the people of Inazuma, who fondly call her the ‘Shirasagi Himegimi,’ the White Heron Princess.",
  author: "Inazuma Records",
  difficulty: "Medium"
},

{
  id: 6,
  text: "Zhongli, a mysterious consultant invited by the Wangsheng Funeral Parlor, is a man of refined manners and striking appearance. Possessing knowledge far beyond that of ordinary people, he is well-versed in etiquette and ancient rites despite his unknown origins. As he presides over the parlor, he is capable of conducting ceremonies that resonate with the order of heaven and earth.",
  author: "Liyue Archives",
  difficulty: "Medium"
},

{
  id: 7,
  text: "Tatsumaki, commonly known as Tornado of Terror, is an S-Class Rank 2 hero and a powerful esper. With her green curled hair and black slit dress, she appears almost like a young girl, yet wields overwhelming psychic strength. As Blast, the Rank 1 hero, rarely shows himself, she is regarded by the Hero Association as their ultimate weapon. Ordinary attacks cannot even reach her, and unlike most heroes, she specializes in long-range combat through telekinesis.",
  author: "Hero Association Records",
  difficulty: "Hard"
},
{
  id: 8,
  text: "Valessa, a laid-back and ever-relaxed warrior of the land of Voluc, is also the owner of a peaceful orchard. She adores hearty, power-filled dishes—especially in enormous quantities. She can leisurely eat through an entire restaurant’s stock as if she were merely enjoying a light dessert afterward.",
  author: "Voluc Chronicles",
  difficulty: "Easy"
}



  // 你可以在这里无限添加...
];

module.exports = {
  getRandomArticle: () => {
    const idx = Math.floor(Math.random() * ARTICLES.length);
    return ARTICLES[idx];
  },
  getAll: () => ARTICLES
};