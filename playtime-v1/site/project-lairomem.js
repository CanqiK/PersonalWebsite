/* LAIROMEM · Live performance, Hengqin Rowing Park. */
(() => {
  const b = (en, zh) => ({en, zh});
  const fig = (key, en, zh) => ({asset: 'lairomem-live-' + key, caption: b(en, zh)});

  const study = (key, en, zh) => ({asset: 'lairomem-process-' + key, caption: b(en, zh)});
  const ig = (handle, name) => ({handle, name});

  window.CANQI_PROJECTS.lairomem = {
    title: b('L.A.I.R.O.M.E.M', '念紀'),
    alternateTitle: b('念紀', 'L.A.I.R.O.M.E.M'),
    year: '2026',
    subtitle: b('Site-specific premiere · Tumbleweed Music & Arts Festival', '在地首演 · 风滚草音乐与艺术节'),
    medium: b('Video Installation × Experimental Theatre', '影像装置 × 实验戏剧'),
    hero: 'lairomem-live-ensemble',
    featureImage: 'lairomem-live-ensemble',
    cardImage: 'lairomem-live-ensemble',
    galleryGestures: true,
    responsiveCover: true,
    heroCaption: b(
      'The dancers reach across the lawn towards Yi’s armchair. Hengqin Rowing Park, December 2026.',
      '舞者从草地另一端伸手，指向 Yi 的扶手椅。2026 年 12 月，珠海横琴赛艇公园。'
    ),
    opening: [
      fig('room', 'In Yi’s living room, a cluster of translucent lights faces the pink armchair.', 'Yi 的客厅里，粉色扶手椅对面亮起一簇半透明的灯。')
    ],
    role: b(
      'I wrote and directed LAIROMEM. I used the sound of a letter dropping into a postbox to mark each scene change and worked with the team on the set, props and wearable elements.',
      '我担任总导演和编剧，把信件落进邮筒的声音写成每一幕的转场信号，并和团队一起设计舞台布景、道具与穿戴装置。'
    ),
    facts: [
      [b('Dates','展演日期'), b('12–13 December 2026', '2026 年 12 月 12–13 日')],
      [b('Venue','地点'), b('Hengqin Rowing Park, Zhuhai, China', '中国珠海 · 横琴赛艇公园')],
      [b('Structure','剧作结构'), b('Prologue, four acts and an epilogue', '序幕、四幕与终幕')]
    ],
    sections: [
      {
        id: 'lairomem-concept',
        title: b('Memories of Guangzhou', '广州街坊的日常记忆'),
        paragraphs: [
          b('Combining spatial installation with immersive experimental theater, this work draws upon the everyday memories of Guangzhou’s neighborhoods. It invites the audience to step into an environment—woven together by installations, physical movement, sound, and imagery—to follow the protagonist as they navigate the tension between the digital realm and reality, ultimately rediscovering their true self and rebuilding human connections.',
            '結合空間裝置展與沉浸式實驗戲劇，從廣州街坊的日常記憶出發，邀請觀眾走入裝置、身體、聲音與影像交織的場域，跟隨主角在智能與真實生活的拉扯中尋回自我，重建人與人的聯繫。'),
          b('The project is led by performance-installation artist Canqi (as general director) and interdisciplinary artist ZHU Kio (as technical director), in collaboration with the 2027 graduation project cohort from the School of Architecture and Design at the Guangzhou Academy of Fine Arts, alongside a group of dancers. Together, they explore the intersection of local memory and spatial performance within the digital age.',
            '作品由行為裝置藝術家 Canqi 燦琪擔任總導演、跨媒介藝術家朱祺皓（ZHU Kio）擔任技術導演，聯同廣州美術學院建築藝術設計學院 2027 屆畢業設計課題組及舞者共創，探索數字時代的地方記憶與空間表演。')
        ],
        images: [
          study('ink', 'MandyLin’s lettering studies. Reversing the characters of 紀念, remembrance, gave the play its title, 念紀.', 'MandyLin 的书法试稿。把「紀念」二字调换位置，便有了「念紀」。')
        ],
        subsections: [{
          id: 'lairomem-letters',
          title: b('Six letters', '六封信'),
          paragraphs: [
            b('What would a monument to an ordinary day look like? I wanted to see if a memory could travel from one hand to another in a letter.',
              '如果为寻常的一天立一座纪念碑，它会是什么样子？我想试试，一段记忆能不能靠一封信，从一个人手里传到另一个人手里。'),
            b('I wrote the play as a journey up a single building. Each floor holds a different part of Guangzhou. Yi stays in her armchair while a second Yi goes out to post a letter.',
              '写剧本时，我把广州的几个地方叠进同一栋楼。Yi 坐在扶手椅上，另一个她却走出房间，去寄一封信。每上一层，她就走进一段不同的城市生活。')
          ],
          sequence: [
            [b('I’m here', '我在这'), b('A letter reaches Yi’s room. The closer she gets to the postbox, the harder the cords pull her back.', '一封信送进房间。Yi 越靠近邮筒，身后的牵引就越强。')],
            [b('People we pass', '那些不被看见的人'), b('On the street and in the metro, one performer becomes a street sweeper, a courier and a familiar fellow commuter.', '在街头与地铁里，同一位舞者先后化身为清洁工、外卖员和每天与 Yi 相遇的通勤者。')],
            [b('In the same room', '同时在场的关系'), b('In an old cinema, Yi steps into the films. When the projector stops, the people who watched alongside her come into view.', 'Yi 走进老电影院的银幕。放映结束，曾经和她坐在同一片黑暗里的人渐渐浮现。')],
            [b('A voice on the roof', '语言、声音与文化'), b('Rain hits the metal awnings. Above the din, Yi hears a Cantonese nursery rhyme she knew as a child.', '暴雨敲在老楼的铁棚上。雨声里响起儿时唱过的粤语童谣「落雨大，水浸街」。')],
            [b('This very moment', '分分秒秒与每刻'), b('The performers line up the chairs and turn towards the audience. A letter can now travel back to the stage.', '舞者们把散落的椅子排成一行，转身面向观众。此时，一封信可以从观众席回到舞台。')],
            [b('A new self', '新的自己'), b('A phone call wakes Yi. She opens the door to find herself holding a sixth letter, addressed to everyone present.', '一通电话惊醒 Yi。她打开门，另一个自己正拿着第六封信。收信人是所有在场的人。')]
          ]
        }]
      },
      {
        id: 'lairomem-rehearsal',
        title: b('From drawing to rehearsal', '从动作草图到排练'),
        paragraphs: [
          b('I drew Yi twice. One figure sits, the other moves. The four people around them have to move as one. A shift in the weight of the core changes how far each dancer can reach.',
            '我把 Yi 画了两次。一个坐着，一个在走。她们身旁的四个人却要像一个身体那样行动。核心的重量一偏，每个舞者能够伸手触及的距离也跟着变了。')
        ],
        imageLayout: 'compact-pair',
        images: [
          study('cast', 'Script sketches for Yi’s physical self, her consciousness and the four doubles.', '剧本手稿。Yi 的本体、意识和四个分身。'),
          study('formation', 'A pencil study of the four dancers supporting the core.', '铅笔草图。四位舞者怎样共同托住核心。')
        ],
        subsections: [{
          id: 'lairomem-workshop',
          title: b('Building the core', '把核心做出来'),
          paragraphs: [
            b('In the studio, a chair marked Yi’s place. The dancers leant into each other to hold a pose. On the workbench, metal rings, flexible tubing and a red lens became bot-red, the AI core they would carry on stage.',
              '排练室里，一把椅子定下了 Yi 的位置，舞者们互相借力，维持同一个姿势。工作台上，金属环、软管和红色透镜拼成了 bot-red，舞者们要在台上一起托起的智能核心。')
          ],
          imageLayout: 'compact-pair',
          images: [
            study('rehearsal', 'Rehearsing the chain of bodies behind Yi’s chair.', '排练中，舞者在 Yi 的椅背后依次承接彼此的重量。'),
            study('fabrication', 'Fitting the red lens into the frame of bot-red.', '为 bot-red 的框架装上红色透镜。')
          ]
        }]
      },
      {
        id: 'lairomem-site',
        title: b('A stage between trees', '树与树之间的舞台'),
        paragraphs: [
          b('In the script, Yi climbs a building, one floor at a time. The site in Hengqin was a level stretch of grass. We measured the gaps between trees and drew the playing area directly onto a photograph.',
            '剧本里的 Yi 一层层往上走，横琴的场地却是一片平坦的草地。我们量下树与树之间的距离，在现场照片上直接画出演区。')
        ],
        imageLayout: 'leading-pair',
        images: [
          study('ground', 'Field notes on the spacing of the trees.', '勘场手稿，记录树木之间的距离。'),
          study('site', 'An early arrangement of the set and the performers on site.', '在勘场照片上推敲布景与人物的位置。'),
          study('layout', 'The stage model places Yi’s room and the postbox on opposite sides of the lawn.', '剧本里的舞台模型，Yi 的客厅和邮筒分处草地两端。')
        ],
        subsections: [
          {
            id: 'lairomem-cues',
            title: b('Lighting and projection', '灯光与投影设计'),
            paragraphs: [
              b('We staggered the screens so that a single image could break across several planes. The lighting positions follow the trees around the edge of the lawn, leaving the centre clear for movement.',
                '我们把投影幕错开，让一幅影像分散到好几个平面上。灯位沿着草地边缘的树木排开，把中间的位置留给舞者。')
            ],
            images: [study('lighting', 'Lighting positions, projection, power and DMX control lines.', '灯位、投影、电源和 DMX 控制线路布置图。')]
          },
          {
            id: 'lairomem-setup', title: b('From studio to site', '从室内测试到现场合成'), paragraphs: [],
            imageLayout: 'compact-pair',
            images: [
              study('projection', 'Testing colour across the offset panels indoors.', '在室内测试不同角度的幕面如何接住色光。'),
              fig('panels', 'Setting the doors at different angles on the grass.', '在草地上调整门板的角度。'),
              study('booth', 'Sound and lighting cues during a night run-through.', '入夜后，从控制台核对声音与灯光的进场时机。'),
              fig('daylight', 'The team at the screens in daylight.', '日光下，团队在幕前准备。')
            ]
          }
        ]
      },
      {
        id: 'lairomem-bodies',
        title: b('Two bodies for Yi', '两个 Yi'),
        paragraphs: [
          b('One Yi stays in the armchair. The other walks through the city. From the lawn, the audience can watch them both and catch the moments when their gestures coincide.',
            '一个 Yi 留在扶手椅上，另一个 Yi 在城市里穿行。观众坐在草地上，能同时看见她们，也能看见两个人的动作偶尔重合。')
        ],
        gallery: [
          fig('blue', 'Beyond the blue light, figures gather at the doors.', '蓝光背后，几个人影在门边聚拢。'),
          fig('touch', 'A second pair of hands reaches over the chair.', '另一双手从椅背后伸来。'),
          fig('reading', 'Yi raises her hands towards the light.', 'Yi 迎着光抬起双手。'),
          fig('rise', 'She stands and reaches into the light.', '她站起来，把手伸进光里。'),
          fig('still', 'A hand comes to rest at her throat.', '一只手停在喉间。')
        ]
      },
      {
        id: 'lairomem-rain',
        title: b('Rain on a tin roof', '落雨大，水浸街'),
        paragraphs: [
          b('In the scene on the roof, the sound of rain on a metal awning gives way to a Cantonese nursery rhyme. A transparent umbrella passes between the dancers.',
            '天台这一场，雨点敲打铁棚的声音渐渐退下去，露出一句小时候唱过的粤语童谣。舞者之间传过一把透明的伞。')
        ],
        images: [
          fig('rain', 'The ribs of the umbrella catch the violet light.', '紫光照亮了透明的伞骨。')
        ],
        gallery: [
          fig('crowd', 'At the doors, the dancers pull in opposite directions.', '门前，舞者向两侧拉开。'),
          fig('bend', 'A line of bodies folds towards the ground.', '一排身体向地面折下去。'),
          fig('shelter', 'The umbrella comes down to the grass.', '伞落到了草地上。'),
          fig('shadow', 'Two figures against the last strip of light.', '最后一束光里的两个身影。'),
          fig('crossing', 'The group crosses the stage between amber and violet light.', '舞者从琥珀色和紫色的光里穿过。')
        ],
        subsections: [{
          id: 'lairomem-backlight', title: b('In silhouette', '逆光'), paragraphs: [],
          imageLayout: 'compact-pair',
          images: [
            fig('canopy', 'The umbrella seen from below.', '从伞下向上看。'),
            fig('mist', 'Light breaks through the haze behind the dancers.', '光从舞者身后的薄雾中透出来。')
          ]
        }]
      },
      {
        id: 'lairomem-stage',
        title: b('The doors light up', '门板亮起来'),
        paragraphs: [
          b('At night, the white doors become projection screens. A change of light takes Yi from the living room into an old cinema. A single gaze spreads across the doors.',
            '入夜，白色门板变成银幕。光一变，Yi 从客厅走进了老电影院。同一双眼睛在几扇门上同时睁开。')
        ],
        images: [
          fig('hand', 'A raised hand in silhouette against a golden panel.', '金色门板前，舞者举起一只手。')
        ],
        subsections: [
          {
            id: 'lairomem-core', title: b('The eye of the machine', '机器的眼睛'),
            paragraphs: [
              b('Four dancers share the weight of a metal frame with a red eye at its centre. Together they play the artificial intelligence Yi turns to for company. As the play unfolds, each steps away to become someone from her neighbourhood.',
                '四位舞者共同承托一个金属框架，正中是一只红色的眼睛。他们合在一起，扮演陪伴 Yi 的人工智能。随着剧情展开，舞者逐个离开装置，成为她在街坊里遇见的人。')
            ],
            gallery: [
              fig('lens', 'The red lens at the centre of the frame.', '金属框架中央的红色透镜。'),
              fig('core', 'The frame and its straps on the lawn.', '放在草地上的框架和绑带。'),
              fig('table', 'The living room, seen through the trees.', '从树间望向亮灯的客厅。'),
              fig('gaze', 'A face stretches across the doors beside the postbox.', '邮筒旁，一张脸横跨几扇门。'),
              fig('eyes', 'The gaze multiplies across the screens.', '同一双眼睛在幕面上反复出现。')
            ]
          },
          {
            id: 'lairomem-details', title: b('Bodies and objects', '身体与物件'), paragraphs: [],
            imageLayout: 'compact-pair',
            images: [
              fig('figures', 'A hand on a shoulder, a turn of the head.', '从搭肩到回望，舞者的动作切片。'),
              fig('objects', 'The postbox, the core and the lights in Yi’s room.', '邮筒、智能核心和 Yi 房间里的灯。')
            ]
          },
          {
            id: 'lairomem-frames', title: b('The performance in six frames', '六个现场瞬间'), paragraphs: [],
            imageLayout: 'compact-pair',
            images: [
              fig('triptych', 'Three moments on the lawn, ending with the letter.', '草地上的三个瞬间，最后一幕落在信上。'),
              fig('screens', 'Three changes of projection across the doors.', '门板上的三次光影变化。')
            ]
          }
        ]
      },
      {
        id: 'lairomem-company',
        title: b('Everyone present', '所有在场的人'),
        paragraphs: [
          b('The dancers turn towards the audience. The sixth letter is addressed to everyone present.',
            '舞者们转过身来，面朝观众。第六封信，写给所有在场的人。')
        ],
        images: [
          fig('audience', 'A view of the stage from the audience.', '从观众席看向舞台。')
        ],
        subsections: [{
          id: 'lairomem-portraits', title: b('The company', '台前幕后'), paragraphs: [],
          imageLayout: 'compact-pair',
          images: [
            fig('cast', 'LAIROMEM portrait series.', '《念紀》人物肖像组照。'),
            fig('company', 'After the performance at Hengqin Rowing Park.', '演出后，大家在横琴赛艇公园合影。')
          ]
        }]
      },
      {
        id: 'lairomem-credits',
        title: b('Credits and thanks', '演职人员与致谢'),
        creditGroups: [
          {
            title: b('Creative team', '主创团队'),
            rows: [
              [b('Director and playwright', '总导演、编剧'), 'Canqi 燦琪', ig('lcanqi')],
              [b('Technical director', '技术导演'), '朱祺皓 ZHU Kio', ig('whiskyjarjar')],
              [b('Choreography advisor', '编舞顾问'), ig('hannah_0526_')],
              [b('Co-creation', '共同创作'), b('Algorithmic Fictions 演算虚构 · GAFA School of Architecture and Art Design, Class of 2027', '演算虚构 Algorithmic Fictions · 广州美术学院建筑艺术设计学院 2027 届毕业设计课题组')],
              [b('Music production', '音乐制作'), ig('haitao.song_'), ig('juice_shuting'), ig('allanwanghc', 'Allan')],
              [b('Calligraphy', '书法'), '@MandyLin']
            ]
          },
          {
            title: b('Cast', '演出阵容'),
            rows: [
              [b('Yi’s Consciousness', 'Yi 的意识'), ig('hannah_0526_')],
              [b('Yi’s Physical Self', 'Yi 的本体'), 'Judy'],
              ['Double A', ig('zebinlinj')],
              ['Double B', '肉丸'],
              ['Double C', ig('doneyisen')],
              ['Double D', 'Zhang Yaping'],
              [b('AI Core', '智能核心'), 'bot-red']
            ]
          },
          {
            title: b('Special thanks', '特别鸣谢'),
            rows: [
              [b('Festival invitation', '主办邀请'), 'Tumbleweed Music & Arts Festival', ig('tumbleweed.fes')],
              [b('Equipment and materials', '设备物料支持'), '@客聽HakTang', '@长屋'],
              [b('With support from', '特别支持'), ig('zhan_lu_1223')]
            ]
          }
        ],
        thanks: b('Thank you to the dancers and crew who rehearsed against the clock and braved the weather, to the installation, film and photography teams, to everyone who helped on site and to everyone who came to see us.',
          '感谢争分夺秒排练、冒着风雨演出的舞者与工作人员，感谢装置、摄像、摄影团队，感谢每一位在现场帮忙的朋友，以及所有来到草地上看我们演出的人。')
      },
      {
        id: 'lairomem-note',
        title: b('Director’s note', '导演手记'),
        signedNote: {
          lang: 'en',
          closingLang: 'fr',
          title: 'Video Installation × Experimental Theatre',
          paragraphs: [
            'It had been three years since I last directed experimental theatre. I thought I knew what I was in for. I didn’t.',
            'We had barely any time, a changing cast, equipment breaking down on site and weather that couldn’t make up its mind. Our core team gave it everything. With dancers from the Guangzhou Academy of Fine Arts (GAFA) and beyond, and friends who kept showing up for us, we pulled it all together at the very last moment.',
            'Spatial design, scriptwriting, movement, choreography, installation, projection, sound, moving images, interaction… All at once. The many threads of the narrative mirrored the very process of its making. 「念紀」 itself became an act of remembrance.',
            'Friends, students, collaborators, co-creators. Familiar spaces, familiar ways of making. The same old gang of scavengers, hunting for junk together and turning it into installations.',
            ['It all took me straight back to my days at ', ig('aais_interprofessionals'), '. The familiar chaos, the little breakthroughs, the exhaustion and the sheer joy of making something together.'],
            'This time, I was also mentoring final-year students at GAFA. In directing this piece, I found myself honouring a promise I’d made to myself years ago about how I wanted to make art.',
            'Perhaps all the struggles, doubts and uncertainties were precisely what made it so moving when everything finally fell into place. I feel incredibly fortunate to have shared this journey with all of you.',
            '「念紀」 is about the time and space we share, those fleeting moments of resonance and unspoken understanding, the people near and far, and the countless moments that make up our here and now.',
            'Having premiered at Tumbleweed Music & Arts Festival, perhaps 「念紀」 too will move like a tumbleweed, forever wandering, growing and coming alive anew.'
          ],
          closing: ['"Tu finiras par tomber."', "Alors, brûlons tant qu'il est encore temps."],
          signature: 'Canqi 燦琪'
        }
      }
    ],
    related:['power-off','gavel-room']
  };
})();
