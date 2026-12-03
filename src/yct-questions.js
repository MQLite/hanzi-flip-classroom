// Original classroom questions organized by the skills of each YCT level.
const picture = (icon, alt, text) => ({icon, alt, text});
const listen = (clip, transcript, options, answer, pictureChoices = false) => ({
  section:'listening', kind:'choice', clip, transcript, options, answer,
  prompt:pictureChoices ? '请听录音，选图片。' : '请听录音，选答案。',
  promptEnglish:pictureChoices ? 'Listen and choose the matching picture.' : 'Listen and choose the answer.',
});
const read = (prompt, options, answer, image) => ({
  section:'reading', kind:'choice', prompt, options, answer, image,
  promptEnglish:image ? 'Look at the picture and choose the word.' : 'Read and choose the answer.',
});

const cat = picture('🐈', 'Cat', '猫');
const dog = picture('🐕', 'Dog', '狗');
const fish = picture('🐟', 'Fish', '鱼');
const book = picture('📘', 'Book', '书');
const chair = picture('🪑', 'Chair', '椅子');
const pencil = picture('✏️', 'Pencil', '笔');
const apple = picture('🍎', 'Apple', '苹果');
const banana = picture('🍌', 'Banana', '香蕉');
const watermelon = picture('🍉', 'Watermelon', '西瓜');
const water = picture('💧', 'Water', '水');
const rice = picture('🍚', 'Rice', '米饭');
const milk = picture('🥛', 'Milk', '牛奶');

export const YCT_LEVELS = {
  1: {
    label:'一级',
    description:'认读日常词语，听懂简单的问候和介绍。',
    questions:[
      listen('1-1','猫。',[cat,dog,fish],0,true),
      listen('1-2','这是一本书。',[pencil,book,chair],1,true),
      listen('1-3','这是苹果。',[banana,watermelon,apple],2,true),
      listen('1-4','狗。',[fish,dog,cat],1,true),
      listen('1-5','我喝水。',[water,rice,milk],0,true),
      read('看图选词。',['狗','猫','鱼'],1,cat),
      read('看图选词。',['椅子','书','笔'],2,pencil),
      read('你好！',['你好！','谢谢！','再见！'],0),
      read('你叫什么名字？',['我八岁。','我是学生。','我叫小雨。'],2),
      read('我有两个苹果。苹果有几个？',['一个','两个','三个'],1),
    ],
  },
  2: {
    label:'二级',
    description:'听懂简短的日常表达，读懂时间、地点和喜好。',
    questions:[
      listen('2-1','我星期一去学校。星期几去学校？',['星期一','星期三','星期五'],0),
      listen('2-2','桌子上有两本书。桌子上有什么？',['一个书包','两本书','三支笔'],1),
      listen('2-3','妹妹不喝牛奶，她喝水。妹妹喝什么？',['茶','牛奶','水'],2),
      listen('2-4','我家有四个人。家里有几个人？',['三个人','四个人','五个人'],1),
      listen('2-5','现在八点，我要去学校。现在几点？',['七点','八点','九点'],1),
      read('星期六我和爸爸去公园。我们去哪儿？',['学校','公园','医院'],1),
      read('她喜欢猫，不喜欢狗。她喜欢什么？',['猫','狗','鱼'],0),
      read('今天下雨，我们在家看书。我们在做什么？',['看书','唱歌','喝水'],0),
      read('这个苹果三块钱，那个苹果两块钱。这个苹果多少钱？',['一块','两块','三块'],2),
      read('弟弟六岁，姐姐九岁。谁九岁？',['弟弟','姐姐','妹妹'],1),
    ],
  },
  3: {
    label:'三级',
    description:'从简短的对话和段落里找出关键信息。',
    questions:[
      listen('3-1','小雨本来想坐公共汽车，可是爸爸今天开车送她。小雨怎么去学校？',['走路','坐公共汽车','坐爸爸的车'],2),
      listen('3-2','桌上的杯子是姐姐的。我的杯子在书包旁边。说话人的杯子在哪儿？',['书包旁边','桌子下面','姐姐手里'],0),
      listen('3-3','明天要下雨，我们不去公园了，去看电影吧。明天他们要去哪儿？',['公园','电影院','学校'],1),
      listen('3-4','今天早上我起晚了，没吃早饭。到了学校以后，我才吃了一个面包。说话人在哪儿吃的面包？',['家里','车上','学校'],2),
      listen('3-5','弟弟想买蓝色的生日卡，可是商店里只有红色的，他就买了一张。他买了什么颜色的生日卡？',['蓝色','红色','绿色'],1),
      read('小文的生日是星期五。因为那天要上课，她请朋友星期六下午来家里玩。朋友什么时候来？',['星期五下午','星期六上午','星期六下午'],2),
      read('爷爷不喜欢坐飞机。他说坐火车可以看窗外的风景。爷爷为什么想坐火车？',['想看风景','想早点到','想和朋友说话'],0),
      read('下课后，小安把书还给老师，然后去操场找同学。小安先做了什么？',['找同学','还书','吃午饭'],1),
      read('书店在学校的左边，超市在书店的对面。书店在哪儿？',['学校右边','超市里面','学校左边'],2),
      read('我的自行车太小了，弟弟骑正合适。我把车给了他。现在谁骑这辆自行车？',['弟弟','哥哥','老师'],0),
    ],
  },
  4: {
    label:'四级',
    description:'理解事情的先后和原因，并完成简单的句子和汉字。',
    questions:[
      listen('4-1','演出原来三点开始。因为有几个同学还在路上，老师决定晚半小时开始。演出现在几点开始？',['两点半','三点','三点半'],2),
      listen('4-2','姐姐到了书店才发现没带钱。她先给爸爸打电话，然后在门口等他。姐姐打电话是为什么？',['忘了带钱','不知道书店在哪儿','想找同学'],0),
      listen('4-3','爷爷说走到公园大约要二十分钟。我们还有半小时，所以不用坐车。最后他们怎么去公园？',['坐车','走路','骑自行车'],1),
      listen('4-4','妈妈希望我先把作业做完，晚饭后再练习弹琴。我已经写完作业了。晚饭后说话人要做什么？',['写作业','看电视','弹琴'],2),
      listen('4-5','这件外套穿着正合适，可是颜色太深。我想看看有没有同样大小、颜色浅一点的。说话人想换什么？',['颜色','大小','价钱'],0),
      read('小东每周三放学后练游泳。今天泳池关门，他就带着球去找朋友。小东今天为什么没游泳？',['忘了带东西','泳池关门了','没有朋友陪他'],1),
      read('小梅本想把生日礼物带到学校，但蛋糕太重，她决定请几个同学放学后到家里一起吃。她改了什么安排？',['吃蛋糕的地方','蛋糕的大小','朋友的人数'],0),
      read('“我刚才在图书馆没看见你。”“我到的时候你已经走了。”他们为什么没见面？',['没去同一个地方','有人记错了日期','到达和离开的时间错开了'],2),
      read('想要参加运动会的同学，星期四之前把名字交给王老师。星期五不再收名单。谁还能报名？',['星期三找王老师的同学','星期五才交名字的同学','下周一回学校的同学'],0),
      read('昨天小林答应陪弟弟做手工。虽然自己的作业还有一点没做完，他还是先陪弟弟做了半小时。小林先做了什么？',['做完自己的作业','陪弟弟做手工','去商店买材料'],1),
      {
        section:'writing',kind:'order',prompt:'把词语排成一句话。',promptEnglish:'Put the words in order to make a sentence.',
        tokens:['门','关上','请','把'],answer:['请把门关上'],
      },
      {
        section:'writing',kind:'character',prompt:'请补上一个汉字。',promptEnglish:'Type the missing Chinese character.',
        sentence:'每天早上，闹＿（zhōng）一响，我就起床。',answer:['钟','鐘'],
      },
    ],
  },
};

export const YCT_SECTIONS = {listening:'听力', reading:'阅读', writing:'书写'};
