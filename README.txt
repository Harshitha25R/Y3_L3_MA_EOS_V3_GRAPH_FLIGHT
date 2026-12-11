PACKAGE: Y3_L3_MA_EOS_V3_GRAPH_FLIGHT

"Graph Flight" layout for the Level 3 Maths End of Skill assessment.
Open index.html in a modern browser. Works offline.
Fixed 1920 x 1080 stage, scaled to fit the window, the same as all other projects.

Each answer plots one point on a flight route. Each ILM is a straight line with its own slope. The height of the route is fixed and is not a score.

Questions, answers, thinking levels, ILM names, option order, points and reward limits are the same as Y3_L3_MA_EOS_V1.
Rewards: Paper Plane, Biplane, Jet Plane, Rocket (below 50%, from 50%, from 70%, from 85%).

js/questions.js  question content only
js/app.js        drawings and screens first, assessment engine last
css/main.css     all styling; colours are at the top (--bar is the header and footer)

The layout is built for 18 questions: 6 ILMs of 3 questions, with 3 options each.
