let userPoints = 0;
        let userStreak = 7;
        let quizzesWon = 0;
        let lastDailyQuizDate = null; 
        let quizPointsEarned = 0;
        let quizWasPerfect = false;

        let userCoins = 500;
        let quizStake = 0;
        let quizOpponent = null;
        let quizOpponentScore = 0;
        let quizCoinResult = null; 

        let quizBackgroundImages = [];
        let currentQuizBackground = null;
        let flashcardBackImage = "";
        // ---- Quiz background theme + progress state ----
        function pickRandomQuizBackground(){
          currentQuizBackground = quizBackgroundImages[Math.floor(Math.random() * quizBackgroundImages.length)];
        }
        function applyQuizBackground(){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          if (currentQuizBackground) {
            ov.style.backgroundImage = `url('${currentQuizBackground}')`;
            ov.style.backgroundSize = 'cover';
            ov.style.backgroundPosition = 'center';
            ov.style.backgroundRepeat = 'no-repeat';
          }
        }
        function clearQuizBackground(){
          const ov = document.getElementById('overlay');
          if (!ov) return;
          ov.style.backgroundImage = '';
          ov.style.backgroundSize = '';
          ov.style.backgroundPosition = '';
          ov.style.backgroundRepeat = '';
          currentQuizBackground = null;
        }
        let quizCoinDelta = 0;
        const quizOpponentPool = [
          { id: 'NEX-4471', name: 'Kwame Mensah', color: '#2563eb' },
          { id: 'NEX-8823', name: 'Efua Owusu', color: '#16a34a' },
          { id: 'NEX-1950', name: 'Yaw Darko', color: '#dc2626' },
          { id: 'NEX-6642', name: 'Abena Sarpong', color: '#9333ea' },
          { id: 'NEX-3317', name: 'Kojo Antwi', color: '#ea580c' },
          { id: 'NEX-7205', name: 'Adjoa Mensimah', color: '#0891b2' },
        ];
        const quizStakeOptions = [20, 50, 100, 200, 500, 1000, 1500, 2000];
        let quizFriends = [];

        let leaderboard = [
          { name: 'You', pts: userPoints, me: true },
        ];
        leaderboard.sort((a, b) => b.pts - a.pts);

        function getProgressSnapshot(){
          return {
            userPoints, userCoins, userStreak, quizzesWon, quizWasPerfect,
            lastDailyQuizDate,
          };
        }

        function applyProgressSnapshot(data){
          applyUserState(data);
        }

        async function saveProgress(){
          queueSaveUserState();
        }

        async function loadProgress(){
          await ensureUserStateLoaded();
        }



        // ---- Badges + daily quiz status ----
        function getBadges(){
          const myRank = leaderboard.findIndex(p => p.me);
          return [
            { icon: 'flame', label: '7-day streak', desc: "Complete the Daily Quiz 7 days in a row.", earned: userStreak >= 7 },
            { icon: 'target', label: 'Perfect score', desc: "Answer every question right in a quiz.", earned: quizWasPerfect },
            { icon: 'bolt', label: 'Speed runner', desc: "Pass a timed quiz with a 70%+ score.", earned: quizzesWon > 0 },
            { icon: 'trophy', label: 'Top 10', desc: "Reach the top 10 on the leaderboard.", earned: myRank !== -1 && myRank < 10 },
            { icon: 'crown', label: 'Quiz champion', desc: "Take the #1 spot on the leaderboard.", earned: myRank === 0 },
            { icon: 'gem', label: 'Point collector', desc: "Earn 2,000 points.", earned: userPoints >= 2000 },
          ];
        }

        function todayStr(){ return new Date().toDateString(); }
        function yesterdayStr(){
          const d = new Date();
          d.setDate(d.getDate() - 1);
          return d.toDateString();
        }
        function isDailyQuizDoneToday(){ return lastDailyQuizDate === todayStr(); }

        const dailyQuizBank = [
          { text: "What's the best first step when solving a problem you don't fully understand?", options: ['Guess an answer immediately','Break it into smaller, clearer parts','Ignore it and move on','Wait for someone else to solve it'], correct: 1 },
          { text: "A shop offers '50% off, then an extra 20% off.' What is the total discount?", options: ['70%','60%','56%','50%'], correct: 1 , calc: true },
          { text: 'A train leaves at 2:15pm and arrives at 5:05pm. How long was the journey?', options: ['2h 50m','2h 40m','3h 10m','2h 55m'], correct: 0 , calc: true },
          { text: 'Which planet is closest to the Sun?', options: ['Venus','Mercury','Earth','Mars'], correct: 1 },
          { text: 'What is the boiling point of water at sea level, in Celsius?', options: ['90°','100°','110°','120°'], correct: 1 },
          { text: 'You have 3 apples, give away 1, then buy 4 more. How many do you have now?', options: ['6','7','8','5'], correct: 0 , calc: true },
          { text: 'Which of these is NOT one of the seven continents?', options: ['Antarctica','Greenland','Australia','Europe'], correct: 1 },
          { text: 'If today is Wednesday, what day will it be in 10 days?', options: ['Friday','Saturday','Sunday','Monday'], correct: 1 , calc: true },
          { text: 'Which of these best describes a logical fallacy?', options: ['A true statement backed by strong evidence','A flawed piece of reasoning that weakens an argument','A widely accepted scientific fact','A formal mathematical proof'], correct: 1 },
          { text: 'What is the official currency of Japan?', options: ['Yuan','Won','Yen','Ringgit'], correct: 2 },
          { text: 'A recipe needs 2 cups of flour for 6 servings. How much flour is needed for 9 servings?', options: ['3 cups','2.5 cups','3.5 cups','4 cups'], correct: 0 , calc: true },
          { text: 'Which is the largest ocean on Earth?', options: ['Atlantic','Indian','Arctic','Pacific'], correct: 3 },
          { text: "Given 'All cats are animals,' which conclusion is logically valid?", options: ['All animals are cats','Some animals are cats','No animals are cats','Some cats are not animals'], correct: 1 },
          { text: "'All good employees are punctual. Sarah is punctual.' What can we validly conclude?", options: ['Sarah is a good employee','We cannot conclude Sarah is a good employee from this alone','Sarah is late','Good employees are never punctual'], correct: 1 },
          { text: 'What is the capital of Australia?', options: ['Sydney','Melbourne','Canberra','Perth'], correct: 2 },
          { text: 'What number comes next in the sequence: 2, 4, 8, 16, __?', options: ['24','32','30','20'], correct: 1 , calc: true },
          { text: 'A shirt costs $40 and is on sale for 25% off. What is the sale price?', options: ['$30','$32','$28','$35'], correct: 0 , calc: true },
          { text: 'Ice cream sales and drowning incidents both rise in summer. This is best described as an example of:', options: ['Correlation without proven causation','A direct cause-and-effect relationship','A logical contradiction','An unrelated coincidence with no pattern'], correct: 0 },
          { text: 'What is the freezing point of water in Fahrenheit?', options: ['0°','32°','100°','212°'], correct: 1 },
          { text: "You're planning a trip and notice storm warnings for your route. What's the most reasonable next step?", options: ['Ignore the warnings and leave as planned','Check for updated forecasts and consider delaying or rerouting','Cancel all future travel permanently','Assume the warning is exaggerated'], correct: 1 },
          { text: 'Which gas do plants primarily absorb from the air for photosynthesis?', options: ['Oxygen','Carbon dioxide','Nitrogen','Hydrogen'], correct: 1 },
          { text: 'A rectangle has a length of 8m and a width of 5m. What is its area?', options: ['13 m²','26 m²','40 m²','45 m²'], correct: 2 , calc: true },
          { text: "You get two job offers: one pays more but has a long commute, the other pays less but is flexible and remote. What's the most useful first step?", options: ['Pick whichever sounds more impressive to others','Weigh both against your own priorities around time, money, and lifestyle','Choose whichever company is bigger','Flip a coin'], correct: 1 },
          { text: 'Which of these numbers is a prime number?', options: ['21','27','29','33'], correct: 2 , calc: true },
          { text: 'What is the largest organ in the human body?', options: ['Heart','Liver','Skin','Lungs'], correct: 2 },
          { text: 'A car travels 180 km in 3 hours. What is its average speed?', options: ['45 km/h','60 km/h','50 km/h','70 km/h'], correct: 1 , calc: true },
          { text: 'Which of these is an example of circular reasoning?', options: ["'It's true because I read it in a reliable source'", "'It's true because it says so right here'", "'The experiment was repeated and gave the same result'", "'Most experts agree, based on the evidence'"], correct: 1 },
          { text: 'Who is credited with developing the theory of relativity?', options: ['Isaac Newton','Albert Einstein','Niels Bohr','Galileo Galilei'], correct: 1 },
          { text: "A store's return policy allows returns within 30 days, but you're on day 32. What's the most reasonable action?", options: ['Demand a return anyway and argue', 'Politely ask if there is any flexibility, and accept the answer if not', 'Return it without mentioning the date', 'Give up without even asking'], correct: 1 },
          { text: 'What is 15% of 200?', options: ['15','20','30','35'], correct: 2 , calc: true },
          { text: 'Which continent is the Sahara Desert located on?', options: ['Asia','Africa','Australia','South America'], correct: 1 },
          { text: 'What is the main benefit of checking a claim against multiple independent sources?', options: ['It guarantees the claim is true','It reduces the risk of relying on one biased or mistaken source','It makes the claim sound more exciting','It has no real benefit'], correct: 1 },
          { text: 'How many degrees are in a right angle?', options: ['45°','90°','180°','360°'], correct: 1 },
          { text: 'What is the chemical symbol for gold?', options: ['Ag','Gd','Au','Go'], correct: 2 },
          { text: "You notice you feel unwell a few hours after eating a certain food, more than once. What's the most reasonable next step?", options: ['Assume it is a coincidence and ignore it','Keep track of it over a few more instances before drawing a firm conclusion','Never eat any food again','Tell everyone that food is dangerous'], correct: 1 },
          { text: 'Which is the smallest prime number?', options: ['0','1','2','3'], correct: 2 , calc: true },
          { text: 'Which of these best describes a strawman argument?', options: ["Restating someone's argument fairly before responding", "Misrepresenting someone's argument to make it easier to attack", 'Providing strong evidence for a claim', 'Conceding a valid point in a debate'], correct: 1 },
          { text: 'If you mix equal parts of blue and yellow paint, what color do you get?', options: ['Purple','Orange','Green','Brown'], correct: 2 },
          { text: 'A jacket priced at $80 goes up 10%, then down 10%. What is the final price?', options: ['$80.00','$79.20','$81.00','$78.00'], correct: 1 , calc: true },
          { text: "What does the phrase 'correlation does not imply causation' mean?", options: ['Two things happening together proves one causes the other','Two things can be related without one necessarily causing the other','Correlation is always just coincidence','Causation can never be proven'], correct: 1 },
          { text: 'Which is generally the most reliable way to make a decision under uncertainty?', options: ['Gut feeling alone','Weighing the available evidence and likely outcomes','Copying whatever everyone else is doing','Avoiding the decision entirely'], correct: 1 },
          { text: 'What is the capital of Canada?', options: ['Toronto','Vancouver','Ottawa','Montreal'], correct: 2 },
          { text: 'In a group of 30 people, 18 like tea and 15 like coffee, with 8 liking both. How many like neither?', options: ['5','8','10','3'], correct: 0 , calc: true },
          { text: "'If it rains, the ground gets wet. The ground is wet, therefore it rained.' This reasoning is:", options: ['A valid deduction','A common reasoning error, since other things could have wet the ground','An unbreakable scientific law','A true and airtight conclusion'], correct: 1 },
          { text: 'A house is built so that all four of its outer walls face south. A bear walks past it. What color is the bear most likely to be?', options: ['Brown','Black','White','Grey'], correct: 2, hard:true },
          { text: 'Two girls share the same mother and were born in the exact same hour, day, and year, yet they are not twins. How is this possible?', options: ['They have different fathers','They are two of a set of triplets or more','The birth records are wrong','It is not actually possible'], correct: 1, hard:true },
          { text: 'A prisoner can ask exactly one guard one question to find the safe door. One guard always lies, the other always tells the truth, and there is no other way to tell them apart. Which question works?', options: ["'Which door is safe?'", "'Are you the one who always lies?'", "'What would the other guard say is the safe door?', then pick the opposite door", "'Do you like your job?'"], correct: 2, hard:true },
          { text: "A wife says, 'I am older than my husband.' Her husband says, 'I am younger than my wife.' At least one of them is lying. Who is actually older?", options: ['The wife','The husband','They are the same age','It cannot be determined'], correct: 1, hard:true },
          { text: 'Vinod had 21 hens. All but 11 of them died. How many hens does Vinod have left?', options: ['10','11','21','0'], correct: 1, hard:true , calc: true },
          { text: 'How many times can you subtract the number 5 from 35?', options: ['7 times','Only once: after that, it is no longer 35','5 times','35 times'], correct: 1, hard:true , calc: true },
          { text: 'A farmer has 20 parrots sitting on a fence. He fires a single shot and hits one. How many parrots are left sitting on the fence?', options: ['19','1','0: the noise scares the rest away','20'], correct: 2, hard:true , calc: true },
          { text: 'A woman has five daughters, and every one of those daughters has exactly one brother. How many children does the woman have in total?', options: ['10','6','11','5'], correct: 1, hard:true , calc: true },
          { text: "On a standard clock, how many times do the hour and minute hands overlap between 12:00 and the following 12:00?", options: ['12 times','11 times','24 times','10 times'], correct: 1, hard:true , calc: true },
          { text: 'Two ropes each take exactly 60 minutes to burn end to end, but burn unevenly along their length. Using matches, how can you measure exactly 45 minutes?', options: ["Light one rope at both ends and the other rope at one end, all at the same time; the instant the first rope finishes burning, light the second rope's other end too: it finishes 45 minutes after the start", 'Light both ropes from one end each, at the same time', 'Cut each rope into four equal-looking pieces and time one piece', "There is no way to measure 45 minutes with these ropes"], correct: 0, hard:true , calc: true },
          { text: 'A driver kept a spare tire with a slow puncture in his trunk for an entire long road trip, yet the puncture never affected the trip at all. How is this possible?', options: ['He never actually needed to use the spare tire', 'He drove an unusually smooth route', 'The puncture sealed itself over time', 'He was not really driving, just being towed'], correct: 0, hard:true },
          { text: "In a simple code, each letter is numbered by counting backward from Z, so Z=1, Y=2, X=3, and so on. What number represents the letter 'C'?", options: ['3', '24', '23', '26'], correct: 1, hard:true , calc: true },
          { text: "In a puzzle, a word's code is the number of distinct (non-repeating) letters it contains: for example 'GOOGLE' has 4 distinct letters (G, O, L, E), so its code is 4. Using that same rule, what is the code for 'LETTERS'?", options: ['5', '6', '7', '8'], correct: 0, hard:true , calc: true },
          { text: 'A 56 cm ribbon needs to be cut into 56 separate 1 cm pieces, at a rate of one cut per second. How many cuts (and seconds) does it actually take?', options: ['56', '55', '28', '1'], correct: 1, hard:true , calc: true },
          { text: 'A shirt costs $20 more than a pair of socks. Together, the shirt and socks cost $30. How much does the shirt cost alone?', options: ['$25', '$20', '$10', '$5'], correct: 0, hard:true , calc: true },
          { text: 'Two trains 300 miles apart head toward each other at 50 mph and 100 mph. At the same moment, a bird starts at one train and flies back and forth between the two trains at 150 mph until they meet. How far does the bird travel in total?', options: ['150 miles', '300 miles', '450 miles', '600 miles'], correct: 1, hard:true , calc: true },
          { text: 'A farmer must cross a river with a wolf, a goat, and a cabbage, but his boat only holds himself plus one item at a time. Left alone together, the wolf eats the goat and the goat eats the cabbage. What should he ferry across first?', options: ['The wolf', 'The cabbage', 'The goat', 'Two items at once'], correct: 2, hard:true },
          { text: 'You have an unmarked 3-gallon jug and an unmarked 5-gallon jug. What is the key first move to eventually measure out exactly 4 gallons?', options: ['Fill the 5-gallon jug completely, then pour it into the 3-gallon jug until that one is full, leaving exactly 2 gallons behind in the 5-gallon jug', 'Fill both jugs completely and combine them', 'Fill the 3-gallon jug and pour it into the 5-gallon jug twice in a row', 'It cannot be done with these two jug sizes'], correct: 0, hard:true , calc: true },
          { text: 'A snail at the bottom of a 10-meter well climbs 3 meters every day but slides back 2 meters every night. On which day does it finally climb out?', options: ['Day 8', 'Day 10', 'Day 7', 'Day 5'], correct: 0, hard:true , calc: true },
          { text: "A is B's mother. B is C's father. D is C's sister. How is A related to D?", options: ['A is D\'s aunt', "A is D's grandmother", "A is D's sister", "A is D's mother"], correct: 1, hard:true },
          { text: "If FLOWER is coded as HNQYGT by shifting every letter forward by 2 places in the alphabet, what is the code for GARDEN using the same rule?", options: ['ICTFGP', 'ICTGFP', 'HCTFGP', 'ICSFGP'], correct: 0, hard:true, calc: true },
          { text: 'A shopkeeper marks up a product by 40% above its cost price, then offers a 25% discount on that marked price. What is the shopkeeper\'s overall profit percentage?', options: ['5%', '10%', '15%', '20%'], correct: 0, calc: true },
          { text: "Three friends split a $150 restaurant bill evenly, but later realize $30 of that bill was a dish only one of them ordered and should pay for alone. How much should each of the other two friends be refunded?", options: ['$10 each', '$15 each', '$5 each', '$20 each'], correct: 0, calc: true },
          { text: 'Five sprinters finish a race. Amy finishes before Beth but after Cid. Dan finishes after Beth. Cid finishes after Eve. What is the finishing order, first to last?', options: ['Eve, Cid, Amy, Beth, Dan', 'Cid, Eve, Amy, Beth, Dan', 'Eve, Amy, Cid, Beth, Dan', 'Amy, Eve, Cid, Beth, Dan'], correct: 0, hard:true },
          { text: 'All engineers are analytical. Some analytical people are creative. Which conclusion follows logically?', options: ['All engineers are creative', 'Some engineers may be creative, but this is not guaranteed by the premises', 'No engineers are creative', 'All creative people are engineers'], correct: 1, hard:true },
          { text: 'What comes next in the sequence: 3, 7, 15, 31, 63, __?', options: ['95', '111', '127', '120'], correct: 2, hard:true, calc: true },
          { text: 'Five years ago, a father was 4 times as old as his son. Today, the father is exactly 3 times as old as his son. How old is the son today?', options: ['10', '12', '15', '18'], correct: 2, calc: true },
          { text: 'You roll two fair six-sided dice at once. What is the probability that the two numbers add up to exactly 7?', options: ['1/6', '1/12', '1/9', '1/8'], correct: 0, hard:true, calc: true },
          { text: 'A container holds 4 liters of a 25% acid solution. How many liters of pure (100%) acid must be added to bring it up to a 40% acid solution?', options: ['1 liter', '2 liters', '1.5 liters', '0.5 liter'], correct: 0, calc: true },
          { text: "A company says its supplement helped 90% of a trial group lose weight, and concludes it must work well for everyone. If the trial only included 10 people, what is the biggest flaw in that reasoning?", options: ['Weight loss studies are inherently unreliable', 'A sample of just 10 people is far too small to confidently generalize to everyone', '90% is not a high enough number to matter', 'Supplements never work, so the result must be fake'], correct: 1, hard:true },
          { text: "In a family, the grandfather's age equals twice the father's age minus 20, and the father's age is exactly 3 times the son's age. If the son is 12, how old is the grandfather?", options: ['52', '56', '48', '44'], correct: 0, calc: true },
          { text: 'A man is found dead in a windowless, locked room. The only things in the room are a puddle of water on the floor and a rope hanging from the ceiling. What most likely happened?', options: ['He was poisoned by something in the room', 'He hanged himself while standing on a block of ice, which then melted', 'He drowned in the puddle of water', 'He fell from the ceiling by accident'], correct: 1, hard:true },
          { text: 'Pipe A can fill a tank in 6 hours on its own, and Pipe B can fill the same tank in 3 hours on its own. If both pipes are opened together, how long will it take to fill the tank?', options: ['2 hours', '1.5 hours', '3 hours', '4.5 hours'], correct: 0, calc: true },
          { text: "On an island, knights always tell the truth and knaves always lie. You meet two islanders, X and Y. X says, 'At least one of us is a knave.' What are X and Y?", options: ['X is a knight, Y is a knave', 'X is a knave, Y is a knight', 'Both are knights', 'Both are knaves'], correct: 0, hard:true },
          { text: "A store advertises 'Buy 2, get 1 free' on items priced at $20 each. If you take advantage of the deal for 3 items, what is the effective discount percentage across all three?", options: ['33.3%', '25%', '50%', '20%'], correct: 0, calc: true },
          { text: "A headline claims 'Ice cream sales cause more shark attacks,' pointing out that both rise together every summer. What's the most likely real explanation?", options: ['Ice cream directly attracts sharks to the coast', 'A third factor (warm weather) independently increases both ice cream sales and beach activity', 'Shark attacks make people crave ice cream afterward', 'The data must have been fabricated'], correct: 1, hard:true },
          { text: 'A number is doubled and then increased by 10. The result equals 3 times the original number. What is the original number?', options: ['10', '5', '15', '20'], correct: 0, calc: true },
          { text: 'Sam never goes hiking if it rains. Last Friday, Sam went hiking. What can you validly conclude about the weather that day?', options: ['It definitely rained', 'It definitely did not rain', 'It might have rained lightly', 'Nothing at all can be concluded'], correct: 1, hard:true },
          { text: 'A rectangular garden has a perimeter of 60 meters, and its length is exactly twice its width. What is the area of the garden?', options: ['200 m²', '150 m²', '180 m²', '160 m²'], correct: 0, calc: true },
          { text: 'Every day a lily pad patch doubles in size, and it takes 48 days to cover an entire lake. On which day was the lake exactly half covered?', options: ['Day 47', 'Day 24', 'Day 46', 'Day 45'], correct: 0, hard:true, calc: true },
          { text: "A judge tells a prisoner: 'You will be executed on one weekday next week, but you will not know which day until the morning it happens.' The prisoner reasons his way to the conclusion that the execution can never happen as described, and is then hanged on Wednesday, completely surprised. What is this paradox best known as?", options: ['The unexpected hanging paradox', "The liar's paradox", "Zeno's paradox", 'The prisoner\u2019s dilemma'], correct: 0, hard:true },
          { text: 'Of 100 people surveyed, 65 like coffee, 55 like tea, and 25 like both. How many like neither coffee nor tea?', options: ['5', '10', '15', '20'], correct: 0, hard:true, calc: true },
          { text: 'A man walks into a bar and asks the bartender for a glass of water. The bartender pulls out a gun and points it at him. The man says "thank you" and calmly walks out. Why?', options: ['The man had a gun of his own', 'The man had the hiccups, and the shock cured them', 'The bartender was joking', 'The man was an actor rehearsing a scene'], correct: 1, hard:true },
          { text: 'A survey found that people who sleep with their shoes on are far more likely to wake up with a headache. What is the most likely explanation?', options: ['Wearing shoes to bed directly causes headaches', 'Both are caused by a third factor, such as drinking heavily the night before', 'Headaches make people want to wear shoes to bed', 'The survey data must be fabricated'], correct: 1, hard:true },
          { text: 'You have 12 identical-looking balls, but one is either heavier or lighter than the rest. Using a balance scale, what is the minimum number of weighings needed to guarantee finding the odd ball and whether it is heavier or lighter?', options: ['3', '2', '4', '5'], correct: 0, hard:true, calc: true },
          { text: 'If it takes 5 machines 5 minutes to make 5 widgets, how long would it take 100 machines to make 100 widgets?', options: ['5 minutes', '100 minutes', '20 minutes', '500 minutes'], correct: 0, hard:true, calc: true },
          { text: 'A bat and a ball together cost $1.10. The bat costs $1.00 more than the ball. How much does the ball cost?', options: ['$0.05', '$0.10', '$0.15', '$1.00'], correct: 0, hard:true, calc: true },
          { text: 'In a certain code language, "PENCIL" is written as "QFODJM" by shifting each letter forward by one place. Using the same rule, how is "BOOK" written?', options: ['CPPL', 'CPOL', 'CQPL', 'BPPL'], correct: 0, hard:true, calc: true },
          { text: "Four people, Anna, Ben, Cara, and Dan, sit at a round table. Anna is not next to Ben. Cara is directly opposite Dan. If Ben is directly opposite Anna, who sits next to both Ben and Cara?", options: ['Dan and Anna', 'Anna and Dan', 'Only Anna', 'Only Dan'], correct: 0, hard:true },
          { text: 'A store raises the price of an item by 20%, then later reduces the new price by 20%. Compared to the original price, the item is now:', options: ['4% cheaper than the original price', 'Exactly the same as the original price', '4% more expensive than the original price', '10% cheaper than the original price'], correct: 0, calc: true },
          { text: 'A tech article claims a new drug "reduces risk of illness by 50%," without mentioning that the baseline risk was already just 1 in 10,000. What is the most important thing missing from that headline?', options: ['The absolute risk reduction, which is what actually matters to an individual', 'The name of the drug company', 'The price of the drug', 'The color of the pill'], correct: 0, hard:true },
          { text: 'A father is 4 times as old as his daughter. In 20 years, he will be twice as old as her. How old is the daughter now?', options: ['10', '12', '8', '15'], correct: 0, calc: true },
          { text: 'Three switches outside a room control three light bulbs inside, but you can only enter the room once. How can you determine which switch controls which bulb?', options: ['Turn on switch 1, wait several minutes, turn it off, then turn on switch 2 and enter: the hot-but-off bulb goes with switch 1, the lit bulb with switch 2, and the cold-off bulb with switch 3', 'Flip all three switches on and off randomly and guess', 'It is impossible to determine with only one entry', 'Turn on all three switches at once and observe brightness differences'], correct: 0, hard:true },
          { text: "You're a contestant on a game show with three doors: one hides a car, two hide goats. You pick door 1. The host, who knows what's behind every door, opens door 3 to reveal a goat, then asks if you want to switch to door 2. What should you do to maximize your odds of winning the car?", options: ['Switch to door 2: it now has a 2/3 chance versus 1/3 for door 1', 'Stay with door 1: switching makes no difference', 'It is now a 50/50 guess either way', 'Ask the host to open door 1 instead'], correct: 0, hard:true, calc: true },
          { text: 'One hundred prisoners are each assigned a random unique number from 1 to 100 and must find their own number in one of 100 closed boxes, opening at most 50 boxes each, with all prisoners freed only if every single one finds their own number. If each prisoner opens the box matching their number, then follows the number found inside to the next box, and so on, what is the strategy exploiting?', options: ['The boxes form permutation cycles, and this strategy finds your number whenever your cycle length is 50 or less', 'Random guessing is actually just as effective', 'The prisoners are colluding by passing notes', 'There is no mathematical structure to exploit; it is pure luck either way'], correct: 0, hard:true },
          { text: 'A weather forecaster says there is a 70% chance of rain tomorrow, and it does not rain. Does this mean the forecaster was wrong?', options: ['Not necessarily: a 70% forecast still allows for a 30% chance of no rain, so one dry day is not strong evidence of error', 'Yes, any forecast above 50% that fails to occur is automatically wrong', 'Yes, because probabilities under 100% should never be trusted', 'No, because weather forecasts are never falsifiable'], correct: 0, hard:true },
          { text: "In a village, every person is either a truth-teller (always honest) or a liar (always dishonest). You meet three villagers, A, B, and C. A says, 'B and C are both liars.' B says, 'A is a liar.' Who is telling the truth?", options: ['Only A is telling the truth', 'Only B is telling the truth', 'A and C are both telling the truth', 'It cannot be determined from this information'], correct: 0, hard:true },
          { text: 'A new screening test for a rare disease is 99% accurate, and the disease affects 1 in 10,000 people. If someone tests positive, what is the most reasonable takeaway about their actual chance of having the disease?', options: ["Despite the test's 99% accuracy, their real chance of having the disease is still low, because false positives from the healthy majority vastly outnumber true positives", 'Their chance of having the disease is 99%, matching the test\'s accuracy', 'The test result tells us nothing useful at all', 'A positive result guarantees the disease is present'], correct: 0, hard:true },
          { text: "A company's new hiring algorithm rejects far more applicants from one demographic than another, even though the algorithm was never given applicants' demographic data directly. What is the most likely explanation?", options: ['The algorithm learned to use correlated proxy variables (like zip code or school name) that indirectly encode the excluded demographic information', 'This outcome is statistically impossible without direct demographic data', 'The algorithm must be broken and producing random results', 'Bias can only occur if a variable is explicitly labeled by demographic group'], correct: 0, hard:true },
          { text: 'Five pirates must vote on how to split 100 gold coins, from most to least senior. Each proposes a split; if at least half the pirates (including the proposer) accept, it passes; otherwise the proposer is thrown overboard and the next-most-senior pirate proposes instead. Assuming every pirate is perfectly rational and wants to survive first, then maximize their own gold, how many coins does the most senior pirate propose to keep?', options: ['98', '20', '0', '50'], correct: 0, hard:true, calc: true },
          { text: 'You are shown four cards on a table, showing D, K, 3, and 7. You are told: "Every card with a vowel on one side has an even number on the other." Which card(s) must you flip to test this rule?', options: ['D and 7', 'D and K', 'D and 3 and 7', 'K and 3'], correct: 0, hard:true },
          { text: 'Two students are told a teacher picked two whole numbers, both greater than 1, whose sum is at most 100. Student A is told only the product, Student B only the sum. A says "I don\'t know the numbers, but I know you don\'t know them either." B replies "Now I know the numbers." A then says "Now I know them too." This puzzle is best known as an example of:', options: ['Reasoning based on common knowledge: what each party can deduce not just from the facts, but from what the other party\'s statements reveal about their own knowledge', 'A trick question with no valid solution', 'Simple arithmetic with a unique answer regardless of the dialogue', 'A probability calculation only'], correct: 0, hard:true },
          { text: 'A politician claims "crime dropped 15% after our new policy," using data compared only to the single highest-crime year on record, rather than the years before or after. What statistical trap does this most likely illustrate?', options: ['Regression to the mean: an unusually extreme year is likely to be followed by a less extreme one regardless of any policy', 'A perfectly valid and unbiased comparison', 'Simpson\'s paradox', 'Survivorship bias'], correct: 0, hard:true },
          { text: 'A cyclist rides from home to work at 20 km/h and returns home along the exact same route at 30 km/h. What is her average speed for the whole round trip?', options: ['24 km/h', '25 km/h', '26 km/h', '23 km/h'], correct: 0, calc: true },
          { text: 'A tank of water is infected with bacteria that double in number every minute. It takes exactly 60 minutes for the bacteria to completely fill the tank. If you started with two tanks of bacteria instead of one (same starting size each), how long would it take to fill one tank?', options: ['59 minutes', '30 minutes', '58 minutes', '55 minutes'], correct: 0, hard:true, calc: true },
          { text: 'A used car is sold for $9,900, which represents a 10% loss on what the seller originally paid for it. What did the seller originally pay?', options: ['$11,000', '$10,890', '$10,000', '$9,000'], correct: 0, calc: true },
          { text: 'In a class, the ratio of boys to girls is 3:5. If 4 more boys join the class, the ratio becomes 1:1. How many students are in the class now?', options: ['20', '16', '24', '28'], correct: 0, calc: true },
          { text: 'Alex is taller than Ben. Cara is shorter than Dan. Ben is taller than Dan. Which of these must be true?', options: ['Alex is taller than Dan', 'Cara is taller than Ben', 'Dan is the shortest of all four', 'Alex is shorter than Cara'], correct: 0, hard:true },
          { text: 'A survey of gym members found that those who track their workouts in an app lose more weight on average than those who do not. A fitness brand concludes the app itself causes weight loss. What is the most likely flaw in that conclusion?', options: ['People motivated enough to consistently track their workouts may already be more disciplined about diet and exercise overall: the motivation, not the app, may be doing the work', 'Apps can never be tested for effectiveness', 'The sample size must have been too small to matter', 'Weight loss cannot be measured accurately by any survey'], correct: 0, hard:true },
          { text: 'A number when divided by 9 leaves a remainder of 4, and when divided by 5 leaves a remainder of 3. What is the smallest such positive number?', options: ['13', '22', '31', '40'], correct: 0, calc: true },
          { text: 'A jar contains only red and blue marbles in a 3:4 ratio. After removing 6 red marbles, the ratio becomes 1:2. How many blue marbles are in the jar?', options: ['16', '12', '20', '24'], correct: 0, calc: true },
          { text: 'Every claim in a debate that is not backed by cited evidence is automatically false. This statement itself provides no citation. What does this reveal?', options: ['The statement is self-refuting: by its own rule, it must be considered false since it cites no evidence for itself', 'The statement is obviously and permanently true', 'This is unrelated to the statement\'s own logical consistency', 'The statement can never be evaluated at all'], correct: 0, hard:true },
          { text: 'Your monthly take-home pay is $3,200. Rent is $1,100, utilities average $180, groceries $400, and you want to save at least 15% of your take-home pay. After those fixed costs and savings, how much is left for everything else?', options: ['$1,040', '$1,520', '$960', '$1,200'], correct: 0, calc: true },
          { text: 'Credit Card A charges 22% APR with no annual fee. Credit Card B charges 15% APR but has a $95 annual fee. If you typically carry a $2,000 balance all year, which card costs you less in total, and by roughly how much?', options: ['Card B costs less, by about $45 (about $300 interest + $95 fee vs about $440 interest)', 'Card A costs less, because it has no annual fee at all', 'They cost exactly the same either way', 'Card B always costs more regardless of balance size'], correct: 0, calc: true },
          { text: 'A landlord requires a security deposit equal to one and a half months\' rent, refundable within 30 days of move-out "minus reasonable deductions," with no further definition given. What is the most reasonable thing to do before signing?', options: ['Ask for "reasonable deductions" to be defined in writing, and document the unit\'s condition with photos before moving in', 'Sign immediately since deposits are always fully refunded eventually', 'Refuse to pay any deposit at all', 'Assume the vague wording does not matter since it is standard'], correct: 0, hard:true },
          { text: 'A store advertises a TV as "was $1,200, now $800: save $400!" You later find the same model has been $900 or lower at other retailers for months. What does this most likely reveal about the "was" price?', options: ['The "was" price may be an inflated reference point designed to make the discount look bigger than it really is', 'The deal is definitely the best price available anywhere', 'The store must be losing money on the sale', 'Nothing: reference prices are always accurate and unbiased'], correct: 0, hard:true },
          { text: 'You have three appointments today: a dentist visit that only offers a slot from 10-11am, a work meeting that could be moved to any time before 3pm, and a friend\'s lunch that was set for 12-1pm weeks ago. A colleague now asks to meet at 10:30am for something "important." What is the most reasonable way to handle it?', options: ['Keep the fixed dentist slot, and ask the colleague if the flexible work meeting time could work instead, since it can be rescheduled without breaking any other commitment', 'Cancel the dentist appointment since colleagues take priority', 'Ignore the colleague\'s request entirely without responding', 'Try to attend all four things by leaving each one early'], correct: 0, hard:true },
          { text: 'A 12 oz bag of chips costs $3.99, and a 16 oz bag of the same chips costs $5.49. Which is the better value per ounce?', options: ['The 12 oz bag: about $0.33/oz versus about $0.34/oz for the 16 oz bag', 'The 16 oz bag is always cheaper per ounce simply because it is bigger', 'They are exactly the same value per ounce', 'The 12 oz bag is dramatically cheaper, by more than 20%'], correct: 0, calc: true },
          { text: 'A recipe calls for 2 teaspoons of baking soda, but you only have baking powder. Baking powder is roughly one-third as potent as baking soda for leavening. Roughly how much baking powder should you substitute to get a similar rise?', options: ['About 6 teaspoons (three times as much)', 'Exactly 2 teaspoons, a 1:1 swap', '2/3 teaspoon, since less is needed', 'Baking powder cannot substitute for baking soda in any recipe'], correct: 0, calc: true },
          { text: 'A car loan offer advertises "0% interest for 60 months," but the same dealer offers a $2,000 cash rebate if you decline the financing and pay a competing lender\'s 4% rate instead. On a $30,000 loan, which option is more likely to save you money overall?', options: ['It depends on the math: the rebate reduces the principal up front, so for many loan sizes and terms, taking the rebate plus a low-interest loan elsewhere can beat "free" financing on the full price', 'The 0% offer is always cheaper because there is no interest at all', 'The rebate option is always worse since it involves paying any interest', 'Both options are mathematically identical in every case'], correct: 0, hard:true },
          { text: 'A friend asks to borrow $500 and promises to pay it back "soon," with no set date. You want to help but also protect the friendship and your finances. What is the most reasonable approach?', options: ['Agree only to an amount you could comfortably treat as a gift if unpaid, and put a specific repayment date in writing to avoid ambiguity later', 'Lend the full amount with no conditions since asking for terms would seem rude', 'Refuse to ever lend money to anyone under any circumstances', 'Lend the money but say nothing if it is never repaid, to avoid conflict'], correct: 0, hard:true },
          { text: 'You are comparing two job offers: Job A pays $65,000 with a 45-minute commute each way and full remote flexibility twice a week; Job B pays $70,000 with a 15-minute commute but no remote days at all. What is the most useful next step before deciding?', options: ['Estimate the real cost of the extra commute time and lost flexibility in Job A against the $5,000 pay difference, based on your own priorities', 'Automatically take Job B since the salary number is higher', 'Automatically take Job A since it has some remote flexibility', 'Flip a coin, since both offers are numerically similar'], correct: 0, hard:true },
          { text: 'A news article claims "9 out of 10 dentists recommend this toothpaste," but does not say how many dentists were asked or how they were selected. What is the biggest reason to be cautious about this claim?', options: ['A vague, unverifiable sample can easily be cherry-picked or too small to represent dentists in general', 'Dentists are never a credible source for toothpaste advice', 'The number 9 out of 10 is mathematically impossible', 'Toothpaste claims are always regulated and therefore always accurate'], correct: 0, hard:true },
          { text: 'A friend says, "I\'ve never been in a car accident, so wearing a seatbelt is pointless for me." What is the clearest flaw in this reasoning?', options: ['Past personal experience of avoiding a rare, high-consequence event does not lower the actual future risk of that event occurring', 'The friend is technically correct and seatbelts are only for people who have crashed before', 'Seatbelts only matter in accidents caused by the driver, not others', 'There is no flaw; this is sound statistical reasoning'], correct: 0, hard:true },
          { text: 'You receive an email claiming to be from your bank, urgently asking you to "verify your account" by clicking a link and entering your password within 24 hours or your account will be closed. What is the most reasonable response?', options: ['Do not click the link; instead, contact the bank directly using a phone number or website you already know to be legitimate', 'Click the link immediately since urgency means it must be important', 'Reply to the email asking for more details before deciding', 'Forward the email to friends to see if they got one too, then decide'], correct: 0, hard:true },
          { text: 'Two employees have the exact same performance review scores. One receives a promotion; the other does not, and is told "it wasn\'t the right time." What is the most reasonable next step for the employee who was passed over?', options: ['Ask their manager directly for specific, concrete criteria on what is needed for the next opportunity', 'Assume it was random and never bring it up again', 'Immediately resign without any further conversation', 'Publicly complain to coworkers about the unfairness'], correct: 0, hard:true },
          { text: 'A social media post claims a common household plant "purifies toxins from the air," citing a decades-old NASA study conducted in a small sealed chamber. What is the key issue with applying that finding to a typical home?', options: ['The sealed lab conditions do not scale to a real room with normal airflow, so the practical air-purifying effect in an actual home is far smaller than implied', 'NASA studies are never trustworthy for any purpose', 'Plants cannot photosynthesize indoors at all', 'The claim is entirely fabricated and no such study exists'], correct: 0, hard:true },
          { text: 'A manager says, "Since our top performer works 60-hour weeks, everyone should work 60-hour weeks to be successful." What is the clearest flaw in this reasoning?', options: ['It assumes correlation between one person\'s hours and success proves causation, ignoring other factors like role, skill, or work efficiency', 'The manager is completely correct and this is sound logic', 'Only that specific employee is capable of working 60 hours', 'Success has never been linked to work hours in any way'], correct: 0, hard:true },
          { text: 'You notice a coworker consistently takes credit for a project you both worked on equally. What is the most constructive first step before escalating the issue?', options: ['Have a direct, calm conversation with the coworker about how credit should be shared going forward', 'Immediately report them to HR without ever speaking to them first', 'Say nothing and let resentment build', 'Start taking credit for their work in return'], correct: 0, hard:true },
          { text: 'A restaurant review site shows an average rating of 4.8 stars from 6 reviews, while a competitor shows 4.3 stars from 3,400 reviews. Which is more likely to reflect the restaurant\'s typical quality?', options: ['The 4.3-star rating, since a much larger sample is far less likely to be skewed by a handful of unusually good or bad experiences', 'The 4.8-star rating, since it is the higher number', 'Both are equally reliable regardless of sample size', 'Neither rating means anything without knowing the reviewers personally'], correct: 0, hard:true },
          { text: 'A friend argues, "Vaccines can\'t be dangerous, because the government would never allow something harmful to be given to millions of people." What kind of reasoning does this rely on?', options: ['An appeal to authority: trusting an institution\'s judgment as proof, rather than evaluating the actual evidence', 'A rigorously proven scientific fact requiring no further evidence', 'A logically airtight deduction', 'An example of correlation being mistaken for causation'], correct: 0, hard:true },
          { text: "A man lives on the 12th floor of an apartment building. Every morning he takes the elevator to the ground floor and leaves. Every evening he takes the elevator back, but only rides it to the 8th floor and walks the rest, unless it's raining, in which case he rides it all the way to the 12th floor. Why?", options: ['He is too short to reach the button for the 12th floor, but on rainy days he uses his umbrella to press it', 'He enjoys the exercise except when it rains', 'The elevator breaks down above the 8th floor on sunny days', 'He is avoiding a neighbor who lives on the 10th floor'], correct: 0, hard:true },
          { text: 'A man pushes his car and stops in front of a hotel, and immediately knows he is bankrupt. What is the most likely explanation?', options: ['He is playing Monopoly, and his car piece landed on a hotel he cannot afford to pay rent on', 'He crashed the car directly into the hotel entrance', 'The hotel refused to let him park his broken-down car', 'He is dreaming and the scenario is not meant to make literal sense'], correct: 0, hard:true },
          { text: "Two fathers and two sons go fishing together. Each catches exactly one fish, yet they bring home only three fish total. How is this possible?", options: ['There are only three people in total: a grandfather, his son, and his son\'s son, so one person is both a father and a son', 'One fish was thrown back after being caught', 'They are counting fish in two different units', 'It is not actually possible as described'], correct: 0, hard:true },
          { text: 'A woman shoots her husband, then holds him underwater for five minutes, then hangs him. Minutes later, they enjoy a lovely dinner together. How is this possible?', options: ['She is a photographer who shot a photo of him, developed the film underwater, and hung it up to dry', 'She actually killed him and this is a false description', 'They are actors rehearsing a violent scene', 'The husband has superhuman durability'], correct: 0, hard:true },
          { text: 'You have an empty 5-liter jug and an empty 3-liter jug, plus unlimited water. What is the fewest number of pours needed to end up with exactly 1 liter in the 3-liter jug?', options: ['4 pours: fill the 3L jug and pour it into the 5L jug, fill the 3L jug again, then pour into the 5L jug until full, which leaves exactly 1 liter behind in the 3L jug', 'It cannot be done with a 5-liter and 3-liter jug', '2 pours', '6 pours'], correct: 0, hard:true },
          { text: 'A boy is walking through a forest and finds a golden ring hanging from a tree branch. He puts it on, and instantly forgets how to speak. What most likely happened?', options: ['The "ring" is actually a bee\'s nest, and he was stung and rushed to get help rather than being unable to speak by choice', 'The ring is cursed and rendered him mute by magic', 'He simply chose not to speak to strangers', 'He was so surprised that he became too shy to talk'], correct: 0, hard:true },
          { text: "You're told: 'If the museum is open, then the gift shop is open. The gift shop is closed.' What can you validly conclude?", options: ['The museum must be closed', 'The museum must be open', 'Nothing can be concluded about the museum', 'The gift shop being closed proves nothing either way'], correct: 0, hard:true },
          { text: 'A father leaves his three sons a herd of 17 camels to be split according to his will: the eldest gets half, the middle son gets a third, and the youngest gets a ninth, with no camel to be cut into pieces. A wise neighbor lends them one extra camel to make the division work evenly, then takes back the same camel afterward. How did the division work out?', options: ['18 camels split as 9, 6, and 2 (using the fractions 1/2, 1/3, 1/9 of 18) uses only 17 camels total, leaving the borrowed camel to be returned', 'The neighbor kept the extra camel as payment', 'It is mathematically impossible and the story has no valid solution', 'Each son simply received exactly 17 divided by 3 camels'], correct: 0, hard:true },
          { text: 'A woman gives one son 10 dollars and another son 45 dollars for their birthdays, even though she loves them equally and both are the same age. What is the most likely reason?', options: ['The money reflects different currencies, ages in different years, or another practical difference not stated, such as one son receiving $10 and the other receiving $45 in a different currency worth less', 'She loves one son more than the other', 'The amounts are typos and should be identical', 'There is no possible non-favoritism explanation'], correct: 0, hard:true },
          { text: "Three friends pay $10 each ($30 total) for a hotel room. The clerk realizes the actual price was $25, so she sends $5 back with the bellhop. The bellhop pockets $2 and gives $1 back to each friend, so each friend effectively paid $9 (3 × $9 = $27). Adding the bellhop's $2 to that $27 gives $29, not the original $30. What happened to the seemingly 'missing' dollar?", options: ["There is no missing dollar: the $27 the friends paid already includes the bellhop's $2 (it covers the $25 room plus his $2), so adding his $2 again is the actual error, not a sign of a lost dollar", 'The hotel secretly kept the missing dollar', 'The bellhop took an extra dollar without anyone noticing', 'The math is genuinely inconsistent and truly cannot be resolved'], correct: 0, hard:true },
          { text: 'A farmer must cross a river with a fox, a chicken, and a bag of grain, using a boat that holds only himself plus one item. Left alone, the fox eats the chicken, and the chicken eats the grain. He ferries the chicken across first, then returns empty. What must he do next to get everyone across safely?', options: ['Take the fox across, then bring the chicken back with him, leave the chicken, take the grain across, and finally return for the chicken', 'Take the grain across next, leaving the fox and chicken together', 'Take the fox and grain together, since neither eats the other', 'It cannot be solved with only one item per trip'], correct: 0, hard:true },
          { text: 'During World War II, engineers studied returning bomber planes and found the most bullet holes clustered on the wings and tail, so they proposed reinforcing those areas. A statistician instead argued for reinforcing the engine and cockpit, which had almost no bullet holes. Why was the statistician right?', options: ['Planes hit in the engine or cockpit likely never made it back to be studied: the missing damage pattern on returning planes reveals where hits were actually fatal', 'The engineers had simply miscounted the bullet holes', 'Wings and tails are structurally impossible to reinforce', 'Both areas needed equal reinforcement regardless of the data'], correct: 0, hard:true },
          { text: 'A single grain of sand is not a "heap." Adding one grain to something that is not a heap also does not make it a heap. Yet a million grains of sand clearly do form a heap. What does this expose?', options: ['The vagueness of everyday categories: there is no single, precise grain-count where "not a heap" suddenly becomes "a heap," even though the extremes are obviously different', 'A simple counting error somewhere in the million grains', 'Proof that heaps do not actually exist', 'A flaw that only applies to sand and no other substances'], correct: 0, hard:true },
          { text: 'A wooden ship has every one of its planks gradually replaced over many years until none of the original wood remains. Someone then uses the discarded original planks to build a second ship. Which one is the "real" original ship?', options: ['There is no universally agreed answer: the puzzle exposes that identity over time is a matter of definition, not a simple fact to look up', 'The one with the replaced planks, since it never stopped sailing', 'The one built from the original planks, since it is made of the original material', 'Both ships are automatically fake since neither is truly continuous'], correct: 0, hard:true },
          { text: "A weather app says there's a 90% chance of sun both today and tomorrow. Someone concludes there's a 90% chance the whole weekend will be sunny. What is the flaw in that reasoning?", options: ['If the two days are independent, the chance of both being sunny is 0.9 × 0.9 = 81%, not 90%: combining probabilities requires multiplying, not just repeating the single-day figure', 'Weather forecasts can never be combined across days for any reason', 'The chance of both days being sunny is actually higher than 90%, not lower', 'This reasoning is completely correct as stated'], correct: 0, hard:true },
          { text: 'A locked-room mystery: a woman is found dead in a room with no windows and only one locked door, bolted from the inside. Beside her is a shattered mirror and a puddle of melted wax on the floor. What is a plausible non-supernatural explanation?', options: ['She lit a candle that caused the fire alarm or drew attention, saw her own frightening reflection in the mirror during a power outage and startled herself into a fatal accident, and the wax simply melted from the candle burning down before anyone found her', 'The room was never actually locked to begin with', 'A ghost caused her death, since no other explanation fits', 'She was killed elsewhere and the body placed there afterward, defeating the locked-room premise entirely'], correct: 0, hard:true },
          { text: "A company's ad claims their new vitamin 'is proven to boost energy' based on a study where participants reported feeling more energetic after taking it, but the study had no placebo group for comparison. What is the biggest problem with this evidence?", options: ['Without a placebo group, there is no way to know if the reported energy boost came from the vitamin itself or simply from participants expecting to feel better', 'Vitamins can never realistically be tested in any scientific study', 'Self-reported energy levels are always completely reliable data', 'The study proves the vitamin works regardless of missing controls'], correct: 0, hard:true },
          { text: 'A rope ladder hangs over the side of a ship, with rungs spaced 30 cm apart. At low tide, 6 rungs are visible above the waterline. The tide rises at a rate of 15 cm per hour. How many rungs will be visible above the waterline after 2 hours?', options: ['6: the ladder rises and falls with the ship, so the number of visible rungs above the waterline never changes regardless of the tide', '2', '0', '4'], correct: 0, hard:true },
          { text: "You're offered a choice between two sealed boxes: Box A definitely contains $1,000. Box B contains either $0 or $1,000,000, decided in advance by a predictor who is almost always correct at predicting whether you'll choose only Box B or both boxes. If you choose only Box B, the predictor (having predicted this) will have already put the $1,000,000 inside. If you choose both boxes, the predictor will have predicted that and left Box B empty. What does this thought experiment primarily illustrate?", options: ['A genuine tension between two reasonable decision strategies: dominance reasoning (take both, since the money is already decided) versus expected-value reasoning (take one, to make the predictor\'s past accuracy work in your favor)', 'There is an obviously correct answer that all rational people agree on', 'The predictor must be lying about their accuracy for the scenario to make sense', 'This is purely a math error with no real philosophical content'], correct: 0, hard:true },
          { text: 'What is the largest mammal in the world?', options: ['African elephant', 'Blue whale', 'Giraffe', 'Polar bear'], correct: 1 },
          { text: 'Which language has the most native speakers worldwide?', options: ['English', 'Spanish', 'Mandarin Chinese', 'Hindi'], correct: 2 },
          { text: 'A cinema sells popcorn in a "small" for $4 and a "large" that is exactly double the volume for $6.50. Which size gives more popcorn per dollar?', options: ['The large: it gives more popcorn per dollar than the small', 'The small: it gives more popcorn per dollar', 'They give exactly the same amount per dollar', 'It depends on the shape of the container'], correct: 0, calc: true },
          { text: 'Which of these vitamins is produced by the human body when skin is exposed to sunlight?', options: ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K'], correct: 2 },
          { text: 'If a train travels 240 km in 4 hours, how far will it travel in 7 hours at the same speed?', options: ['420 km', '400 km', '380 km', '360 km'], correct: 0, calc: true },
          { text: 'A father promises his daughter she can stay up late "if she finishes her homework and it isn\'t a school night." Tonight is not a school night, but she has not finished her homework. Can she stay up late?', options: ['No: both conditions joined by "and" must be true, and she has not met the homework condition', 'Yes, since at least one condition is true', 'Yes, because it is not a school night, which was listed second', 'It cannot be determined without more information'], correct: 0, hard:true },
          { text: 'A gym offers Plan A: $40/month with no sign-up fee, or Plan B: $30/month with a one-time $150 sign-up fee. After how many months does Plan A become more expensive in total than Plan B?', options: ['After the 15th month, Plan A costs more in total than Plan B', 'After 5 months', 'After 10 months', 'Plan A is always cheaper, regardless of duration'], correct: 0, hard:true, calc: true },
          { text: 'A person argues, "This new policy must be good because so many people online support it." What is the clearest issue with this reasoning?', options: ['Popularity of an opinion is not the same as evidence that the underlying claim is true or the policy will work well: this is an appeal to popularity', 'Online opinions are always representative of the general public', 'The policy is therefore proven to be effective', 'There is no issue; popularity is sufficient proof on its own'], correct: 0, hard:true },
          { text: 'Which planet in our solar system has the most moons confirmed as of recent counts?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], correct: 1 },
          { text: 'What is the capital of France?', options: ['Lyon', 'Marseille', 'Paris', 'Nice'], correct: 2 },
          { text: 'Which element has the chemical symbol "O"?', options: ['Osmium', 'Oxygen', 'Gold', 'Iron'], correct: 1 },
          { text: 'A store marks up an item by 25% and then offers a 20% discount off the marked-up price. Compared to the original price, the final price is:', options: ['The same as the original price', '5% higher than the original price', '5% lower than the original price', '10% lower than the original price'], correct: 1, calc: true },
          { text: 'Which of these is an example of a sunk cost?', options: ['Money already spent on a non-refundable ticket', 'The price of a ticket you have not bought yet', 'A discount offered on a future purchase', 'An estimate of next month\'s expenses'], correct: 0 },
          { text: 'How many sides does a hexagon have?', options: ['5', '6', '7', '8'], correct: 1 },
          { text: 'If Anna is taller than Ben, and Ben is taller than Cara, who is the shortest?', options: ['Anna', 'Ben', 'Cara', 'Cannot be determined'], correct: 2 },
          { text: 'Which of these best describes an "ad hominem" argument?', options: ['Attacking the person making a claim instead of the claim itself', 'Providing solid evidence for a claim', 'Restating an opponent\'s argument accurately', 'Appealing to a recognized expert on the topic'], correct: 0, hard: true },
          { text: 'A recipe calls for a ratio of 3 parts flour to 1 part sugar. If you use 12 cups of flour, how much sugar do you need?', options: ['3 cups', '4 cups', '6 cups', '9 cups'], correct: 1, calc: true },
          { text: 'Which of these gases makes up the largest percentage of Earth\'s atmosphere?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Argon'], correct: 2 },
          { text: 'You read a headline that oversimplifies a study\'s findings to grab attention. What is the most reasonable next step before sharing it?', options: ['Share it immediately since headlines are always accurate', 'Read the actual study or a fuller article to check what it really found', 'Assume the opposite of the headline is true', 'Ignore the topic entirely going forward'], correct: 1, hard: true },
          { text: 'What is the capital of Italy?', options: ['Milan', 'Venice', 'Rome', 'Florence'], correct: 2 },
          { text: 'Which of these numbers is NOT a multiple of 7?', options: ['21', '35', '42', '48'], correct: 3, calc: true },
          { text: 'Which organ in the human body produces insulin?', options: ['Liver', 'Pancreas', 'Kidney', 'Spleen'], correct: 1 },
          { text: 'A car depreciates by 15% each year. If it is worth $20,000 now, what is it worth after one year?', options: ['$17,000', '$18,500', '$16,500', '$19,000'], correct: 0, calc: true },
          { text: 'Which of these is an example of the "false dilemma" fallacy?', options: ['"Either you support this plan completely, or you don\'t care about the problem at all"', '"Studies from three separate sources support this conclusion"', '"This claim was tested and replicated"', '"Experts in the field broadly agree on this point"'], correct: 0, hard: true },
          { text: 'Which of these is the longest river in the world?', options: ['Amazon', 'Nile', 'Yangtze', 'Mississippi'], correct: 1 },
          { text: 'If a pizza is cut into 8 equal slices and you eat 3, what fraction of the pizza is left?', options: ['3/8', '5/8', '1/2', '1/4'], correct: 1, calc: true },
          { text: 'Which of these best describes an opportunity cost?', options: ['The total amount of money spent on a purchase', 'The value of the next best alternative given up when making a choice', 'A cost that has already been paid and cannot be recovered', 'The tax paid on a purchase'], correct: 1 },
          { text: 'Two runners start at the same point; one runs at 6 mph and the other at 8 mph in the same direction. How far apart are they after 2 hours?', options: ['2 miles', '4 miles', '14 miles', '28 miles'], correct: 1, calc: true },
          { text: 'A restaurant bill comes to $48 and you want to leave an 18% tip. Roughly how much should you leave?', options: ['About $6', 'About $8.60', 'About $10', 'About $14'], correct: 1, calc: true },
          { text: 'Your rent is $1,200 a month and you take home $3,600 a month after tax. What percentage of your take-home pay goes to rent?', options: ['25%', '30%', '33%', '40%'], correct: 2, calc: true },
          { text: 'You need to be at the airport 2 hours before a 6:45pm flight, plus 30 minutes to drive there. What time should you leave home?', options: ['3:45pm', '4:00pm', '4:15pm', '4:45pm'], correct: 2, calc: true },
          { text: 'A recipe serves 4 and calls for 2 teaspoons of salt. How much salt is needed to serve 10 people?', options: ['4 teaspoons', '5 teaspoons', '6 teaspoons', '8 teaspoons'], correct: 1, calc: true },
          { text: 'Your credit card charges 20% APR. What does APR stand for?', options: ['Annual Percentage Rate', 'Average Payment Ratio', 'Approved Purchase Report', 'Annual Payment Requirement'], correct: 0 },
          { text: 'You fill your car with 12 gallons of gas at $3.50 per gallon. How much do you pay?', options: ['$36', '$40', '$42', '$45'], correct: 2, calc: true },
          { text: 'A job offer pays $25/hour for a 40-hour work week. What is the approximate gross pay for a full year (52 weeks)?', options: ['$40,000', '$52,000', '$65,000', '$75,000'], correct: 1, calc: true },
          { text: 'You\'re comparing two phone plans: Plan A is $50/month with unlimited data, Plan B is $35/month plus $5 for every extra GB after 5GB. If you typically use 8GB a month, which plan costs less?', options: ['Plan A', 'Plan B', 'They cost the same', 'Cannot be determined'], correct: 1, calc: true, hard: true },
          { text: 'What is the most important reason to keep an emergency fund?', options: ['To earn high investment returns', 'To cover unexpected expenses without going into debt', 'To avoid ever having a budget', 'To qualify for a mortgage'], correct: 1 },
          { text: 'A washing machine cycle uses 40 liters of water and takes 1 hour. If you run 5 loads a week, how many liters does that use in a week?', options: ['150 liters', '175 liters', '200 liters', '250 liters'], correct: 2, calc: true },
          { text: 'You\'re baking and the recipe uses Celsius, but your oven only shows Fahrenheit. The recipe calls for 180°C. Roughly what is that in Fahrenheit?', options: ['About 320°F', 'About 356°F', 'About 400°F', 'About 250°F'], correct: 1, calc: true },
          { text: 'Which of these is generally the most effective way to build an emergency fund over time?', options: ['Waiting for a windfall like a bonus or gift', 'Automatically setting aside a fixed amount from every paycheck', 'Only saving whatever happens to be left at the end of the month', 'Borrowing from a credit card and saving the difference'], correct: 1 },
          { text: 'You have two job offers: $60,000/year with a 45-minute commute each way, or $54,000/year with a 10-minute commute. Roughly how many extra hours per year does the first job cost you in commuting, assuming 5 days a week, 50 weeks a year?', options: ['About 145 hours', 'About 290 hours', 'About 50 hours', 'About 500 hours'], correct: 1, calc: true, hard: true },
          { text: 'Which of these is the best first step when you notice unfamiliar charges on your bank statement?', options: ['Ignore it, since banks rarely make mistakes', 'Contact your bank promptly to report and investigate the charge', 'Close the account without telling the bank', 'Wait until your next statement to see if it happens again'], correct: 1 },
          { text: 'A parking garage charges $5 for the first hour and $2 for each additional hour. How much would 4 hours of parking cost?', options: ['$8', '$11', '$13', '$20'], correct: 1, calc: true },
          { text: 'You\'re splitting a $96 dinner bill evenly among 6 friends, including a 20% tip already included in that total. How much does each person owe?', options: ['$14', '$16', '$18', '$20'], correct: 1, calc: true },
          { text: 'Which of these is generally the most reliable way to check if a job posting or offer is a scam?', options: ['It asks you to pay money upfront for training or equipment', 'It lists a specific salary range', 'It requires a formal interview', 'It is posted on a well-known job site'], correct: 0, hard: true },
          { text: 'A grocery store sells a 500g bag of rice for $2.50 and a 1.5kg bag for $6.00. Which is the better value per gram?', options: ['The 500g bag', 'The 1.5kg bag', 'They are the same value per gram', 'Cannot be determined'], correct: 1, calc: true },
          { text: 'You set three alarms 5 minutes apart to help you wake up: 6:50am, 6:55am, and 7:00am. If you need to leave the house by 7:40am and getting ready takes 35 minutes, which alarm should you actually get up at to be safe?', options: ['6:50am', '6:55am', '7:00am', 'Any of them, since you have plenty of time either way'], correct: 0, calc: true },
        ];

        const hardQuizBank = dailyQuizBank.filter(q => q.hard);

        // ---- Daily quiz flow ----
        function buildDailyQuizQuestions(){
          return shuffleArray(hardQuizBank).slice(0, 16);
        }

        function startDailyQuiz(){
          if (isDailyQuizDoneToday()) {
            pushInAppNotification("Already done for today", "You've completed today's Daily Quiz. Come back tomorrow for a new one!");
            return;
          }
          startQuizSession('dailyQuiz', 'Daily Quiz', 16, buildDailyQuizQuestions());
        }

        function openDailyQuizIntro(){
          if (isDailyQuizDoneToday()) {
            pushInAppNotification("Already done for today", "You've completed today's Daily Quiz. Come back tomorrow for a new one!");
            return;
          }
          openChallengeModal(dailyQuizIntroHTML());
        }

        function dailyQuizIntroHTML(){
          return `
            <div class="text-2xl font-bold text-gray-900 mb-2">Daily Quiz</div>
            <div class="text-sm text-gray-500 mb-5">Test what you know before it resets tomorrow.</div>
            <div class="w-full flex items-center gap-3 rounded-2xl p-4 mb-3" style="background:rgba(65,105,225,0.06);">
              <div class="w-11 h-11 rounded-full flex items-center justify-center text-white flex-shrink-0" style="background:#16a34a;">${Icon('target','w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="font-bold text-gray-900 text-sm">You Choose 10</div>
                <div class="text-xs text-gray-500">Flip any 10 of the 16 cards to answer them</div>
              </div>
            </div>
            <div class="w-full flex items-center gap-3 rounded-2xl p-4 mb-5" style="background:rgba(245,158,11,0.1);">
              <div class="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style="background:rgba(30,144,255,0.15);color:${NAVY};">${Icon('coin','w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="font-bold text-gray-900 text-sm">20 Coins per Correct Answer</div>
                <div class="text-xs text-gray-500">Coins you can stake later in the Join Quiz</div>
              </div>
            </div>
            <button onclick="closeChallengeModal(); startDailyQuiz();" class="sheet-pill sheet-pill-go w-full text-center py-3 rounded-2xl text-sm mb-3">Start Quiz</button>
            <button onclick="closeChallengeModal()" class="sheet-pill w-full text-center py-3 rounded-2xl text-sm">Cancel</button>`;
        }

        let quizInviteTarget = null;
        let quizInviteWaitTimer = null;
        let quizSearchStake = quizStakeOptions[0];
        let quizSearchTimer = null;

        // ---- Weekly quiz: join, invite, matchmaking, stakes ----
        function openWeeklyQuizJoin(){
          openChallengeModal(quizJoinChooseHTML());
        }

        function quizJoinChooseHTML(){
          return `
            <button onclick="closeChallengeModal()" class="w-8 h-8 flex items-center justify-center text-gray-600 flex-shrink-0 -ml-1 mb-1">${IconBold('back','w-5 h-5')}</button>
            <div class="text-2xl font-bold text-gray-900 mb-2">Join Quiz</div>
            <div class="text-sm text-gray-500 mb-5">Invite a friend to stake and play together, or get matched with someone online staking the same amount.</div>
            <button onclick="openQuizInviteFriend()" class="w-full flex items-center gap-3 rounded-2xl p-4 mb-3 text-left">
              <div class="w-11 h-11 rounded-full flex items-center justify-center text-white flex-shrink-0" style="background:${NAVY};">${Icon('personPlus','w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="font-bold text-gray-900 text-sm">Invite a Friend</div>
                <div class="text-xs text-gray-500">Play someone using their quiz ID</div>
              </div>
            </button>
            <button onclick="openQuizFindMatch()" class="w-full flex items-center gap-3 rounded-2xl p-4 mb-5 text-left">
              <div class="w-11 h-11 rounded-full flex items-center justify-center text-white flex-shrink-0" style="background:#16a34a;">${Icon('search','w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="font-bold text-gray-900 text-sm">Find a Match</div>
                <div class="text-xs text-gray-500">Get paired with someone online staking the same amount</div>
              </div>
            </button>`;
        }

        function openQuizInviteFriend(){
          openChallengeModal(quizInviteFriendHTML());
        }

        function quizWinLossBadgeHTML(p){
          if (!p || !(p.wins || p.losses)) return '';
          const green = (p.wins || 0) >= (p.losses || 0);
          return `<div class="absolute -top-1.5 -right-1.5 text-[9px] font-bold text-white rounded-full px-1" style="background:${green ? '#16a34a' : '#dc2626'};line-height:14px;">${p.wins || 0}-${p.losses || 0}</div>`;
        }

        function quizInviteFriendHTML(){
          return `
            <button onclick="openWeeklyQuizJoin()" class="w-8 h-8 flex items-center justify-center text-gray-600 flex-shrink-0 -ml-1 mb-1">${IconBold('back','w-5 h-5')}</button>
            <div class="text-2xl font-bold text-gray-900 mb-2">Invite a Friend</div>
            <div class="text-sm text-gray-500 mb-4">Send a stake invite to a friend's ID, or pick from your quiz friends below.</div>
            <div class="flex gap-2 mb-5">
              <input id="quiz-friend-id-input" type="text" placeholder="Friend's ID (e.g. NEX-1234)" class="flex-1 min-w-0 rounded-2xl px-4 py-3 text-sm font-semibold text-gray-800" style="background:rgba(65,105,225,0.08); border:1px solid rgba(65,105,225,0.2);">
              <button onclick="quizInviteById()" class="sheet-pill sheet-pill-go text-sm rounded-2xl px-4 flex-shrink-0">Send</button>
            </div>
            ${quizFriends.length ? `
              <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Your quiz friends</div>
              <div class="space-y-2 mb-5">
                ${quizFriends.map(f => `
                  <button onclick="quizInviteFriendById('${f.id}')" class="w-full flex items-center gap-2.5 rounded-2xl p-3 text-left" style="background:rgba(65,105,225,0.06);">
                    <div class="relative flex-shrink-0">
                      <div class="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center text-white font-bold" style="background:${f.color};">${f.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(f.photo))}" class="w-full h-full object-cover">` : escapeHtml(f.name.charAt(0))}</div>
                      ${quizWinLossBadgeHTML(f)}
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="font-bold text-gray-900 text-sm truncate">${escapeHtml(f.name)}</div>
                      <div class="text-xs flex items-center gap-1" style="color:${f.online ? '#16a34a' : '#9ca3af'};">
                        <span style="width:6px;height:6px;border-radius:9999px;flex-shrink:0;background:${f.online ? '#16a34a' : '#9ca3af'};"></span>
                        ${f.online ? 'Online' : 'Offline'}
                      </div>
                    </div>
                    ${Icon('coin','w-4 h-4 text-amber-500 flex-shrink-0')}
                  </button>`).join('')}
              </div>` : `<div class="text-sm text-gray-400 mb-5">No quiz friends yet: add someone after a live match and they'll show up here.</div>`}`;
        }

        function quizInviteFriendById(id){
          const friend = quizFriends.find(f => f.id === id);
          if (!friend) return;
          quizInviteTarget = friend;
          openChallengeModal(quizInviteStakeHTML());
        }

        function quizInviteById(){
          const input = document.getElementById('quiz-friend-id-input');
          const id = (input ? input.value : '').trim();
          if (!id) return;
          const existing = quizFriends.find(f => f.id.toLowerCase() === id.toLowerCase());
          const palette = ['#2563eb','#16a34a','#dc2626','#9333ea','#ea580c','#0891b2'];
          quizInviteTarget = existing || {
            id: id.toUpperCase(),
            name: 'Player ' + id.replace(/[^0-9]/g, '').slice(-4).padStart(3, '0'),
            color: palette[Math.floor(Math.random() * palette.length)],
            online: Math.random() > 0.35,
          };
          openChallengeModal(quizInviteStakeHTML());
        }

        function quizInviteStakeHTML(){
          const t = quizInviteTarget;
          return `
            <div class="text-2xl font-bold text-gray-900 mb-2">Invite ${escapeHtml(t.name)}</div>
            <div class="text-sm text-gray-500 mb-5">Choose a stake to send. If they accept, you'll both be matched into the same live quiz.</div>
            <div class="flex items-center justify-between rounded-2xl p-4 mb-5" style="background:rgba(65,105,225,0.08);">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="relative flex-shrink-0">
                  <div class="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold" style="background:${t.color};">${escapeHtml(t.name.charAt(0))}</div>
                  ${quizWinLossBadgeHTML(t)}
                </div>
                <div class="min-w-0">
                  <div class="font-bold text-gray-900 text-sm truncate">${escapeHtml(t.name)}</div>
                  <div class="text-xs" style="color:${t.online ? '#16a34a' : '#9ca3af'};">${t.online ? 'Online' : 'Offline: invite waits until they are'}</div>
                </div>
              </div>
              <div class="text-xs font-semibold text-gray-400 flex-shrink-0">${escapeHtml(t.id)}</div>
            </div>
            <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Choose your stake</div>
            <div class="grid mb-4" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:0.375rem;">
              ${quizStakeOptions.map(amt => `
                <button onclick="sendQuizInvite(${amt})" class="aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 font-bold text-xs ${userCoins < amt ? 'opacity-40 pointer-events-none' : ''}" style="background:rgba(245,158,11,0.12);color:#b45309;">
                  ${Icon('coin','w-3 h-3')} <span>${amt}</span>
                </button>`).join('')}
            </div>
            <div class="text-xs text-gray-400 mb-4 flex items-center gap-1.5">${Icon('coin','w-3.5 h-3.5 text-amber-500')} Balance: ${userCoins.toLocaleString()} coins.</div>
            <button onclick="closeChallengeModal()" class="sheet-pill w-full text-center py-3 rounded-2xl text-sm">Cancel</button>`;
        }

        function sendQuizInvite(amount){
          if (userCoins < amount || !quizInviteTarget) return;
          const target = quizInviteTarget;
          openChallengeModal(quizInvitePendingHTML(amount));
          clearTimeout(quizInviteWaitTimer);
          const delay = target.online ? 1300 + Math.random() * 900 : 3000;
          quizInviteWaitTimer = setTimeout(() => {
            if (!target.online && Math.random() < 0.35) {
              openChallengeModal(quizInviteDeclinedHTML(target));
              return;
            }
            quizOpponent = { id: target.id, name: target.name, color: target.color, wins: target.wins, losses: target.losses };
            joinWeeklyQuizWithStake(amount);
          }, delay);
        }

        function quizInvitePendingHTML(amount){
          const t = quizInviteTarget;
          return `
            <div class="text-center py-4">
              <div class="relative w-20 h-20 mx-auto mb-4">
                <div class="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-white font-bold text-xl" style="background:${t.color};">${t.photo ? `<img alt="Profile photo" src="${escapeHtml(stitchSafeUrl(t.photo))}" class="w-full h-full object-cover">` : escapeHtml(t.name.charAt(0))}</div>
                ${quizWinLossBadgeHTML(t)}
              </div>
              <div class="text-lg font-bold text-gray-900 mb-1">Waiting for ${escapeHtml(t.name)}...</div>
              <div class="text-sm text-gray-500 mb-6">You sent a ${amount}-coin quiz invite. The match starts automatically once they accept.</div>
              <button onclick="cancelQuizInvite()" class="sheet-pill w-full text-center py-3 rounded-2xl text-sm">Cancel Invite</button>
            </div>`;
        }

        function cancelQuizInvite(){
          clearTimeout(quizInviteWaitTimer);
          closeChallengeModal();
        }

        function quizInviteDeclinedHTML(target){
          return `
            <div class="text-center py-4">
              <div class="text-lg font-bold text-gray-900 mb-1">No response from ${escapeHtml(target.name)}</div>
              <div class="text-sm text-gray-500 mb-6">They didn't accept in time, so no coins were staked.</div>
              <button onclick="closeChallengeModal()" class="sheet-pill w-full text-center py-3 rounded-2xl text-sm">Close</button>
            </div>`;
        }

        function openQuizFindMatch(){
          openChallengeModal(quizFindMatchStakeHTML());
        }

        function quizFindMatchStakeHTML(){
          return `
            <button onclick="openWeeklyQuizJoin()" class="w-8 h-8 flex items-center justify-center text-gray-600 flex-shrink-0 -ml-1 mb-1">${IconBold('back','w-5 h-5')}</button>
            <div class="text-2xl font-bold text-gray-900 mb-2">Find a Match</div>
            <div class="text-sm text-gray-500 mb-5">Pick a stake and we'll pair you with an online player staking the same amount.</div>
            <div class="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Choose your stake</div>
            <div class="grid mb-4" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:0.375rem;">
              ${quizStakeOptions.map(amt => `
                <button onclick="startQuizMatchSearch(${amt})" class="aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 font-bold text-xs ${userCoins < amt ? 'opacity-40 pointer-events-none' : ''}" style="background:rgba(245,158,11,0.12);color:#b45309;">
                  ${Icon('coin','w-3 h-3')} <span>${amt}</span>
                </button>`).join('')}
            </div>
            <div class="text-xs text-gray-400 mb-4 flex items-center gap-1.5">${Icon('coin','w-3.5 h-3.5 text-amber-500')} Balance: ${userCoins.toLocaleString()} coins.</div>`;
        }

        function startQuizMatchSearch(amount){
          if (userCoins < amount) return;
          quizSearchStake = amount;
          openChallengeModal(quizSearchingHTML());
          clearTimeout(quizSearchTimer);
          quizSearchTimer = setTimeout(() => {
            quizOpponent = quizOpponentPool[Math.floor(Math.random() * quizOpponentPool.length)];
            openChallengeModal(quizMatchFoundHTML(amount));
          }, 1500 + Math.random() * 1000);
        }

        function cancelQuizMatchSearch(){
          clearTimeout(quizSearchTimer);
          closeChallengeModal();
        }

        function quizSearchingHTML(){
          return `
            <div class="text-center py-6">
              <div class="sheet-top-icon w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center" style="background:rgba(65,105,225,0.12);">${Icon('search','w-7 h-7')}</div>
              <div class="text-lg font-bold text-gray-900 mb-1">Searching for a match...</div>
              <div class="text-sm text-gray-500 mb-6">Looking for someone online staking ${quizSearchStake} coins.</div>
              <button onclick="cancelQuizMatchSearch()" class="sheet-pill w-full text-center py-3 rounded-2xl text-sm">Cancel</button>
            </div>`;
        }

        function quizMatchFoundHTML(amount, added){
          const opponent = quizOpponent || quizOpponentPool[0];
          const friendRecord = quizFriends.find(f => f.id === opponent.id);
          const isFriend = added || !!friendRecord;
          return `
            <div class="text-2xl font-bold text-gray-900 mb-2">Match Found!</div>
            <div class="text-sm text-gray-500 mb-5">Staking ${amount} coins each. Score higher than them to double your stake.</div>
            <div class="flex items-center justify-between rounded-2xl p-4 mb-5" style="background:rgba(65,105,225,0.08);">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="relative flex-shrink-0">
                  <div class="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold" style="background:${opponent.color};">${escapeHtml(opponent.name.charAt(0))}</div>
                  ${quizWinLossBadgeHTML(friendRecord || opponent)}
                </div>
                <div class="min-w-0">
                  <div class="font-bold text-gray-900 text-sm truncate">${escapeHtml(opponent.name)}</div>
                  <div class="text-xs text-gray-500">Opponent</div>
                </div>
              </div>
              ${Icon('bolt','w-5 h-5 text-amber-500 flex-shrink-0')}
              <div class="font-bold text-sm flex-shrink-0" style="color:${NAVY};">You</div>
            </div>
            <button onclick="quizAddFriendFromMatch(${amount})" class="sheet-pill sheet-pill-go w-full flex items-center justify-center gap-2 text-center py-3 rounded-2xl text-sm mb-3 ${isFriend ? 'opacity-60 pointer-events-none' : ''}">${Icon('personPlus','w-4 h-4')} ${isFriend ? 'Added as Friend' : 'Add as Friend'}</button>
            <button onclick="joinWeeklyQuizWithStake(${amount})" class="sheet-pill sheet-pill-go w-full text-center py-3 rounded-2xl text-sm">Start Match</button>`;
        }

        function quizAddFriendFromMatch(amount){
          quizAddFriend(quizOpponent);
          openChallengeModal(quizMatchFoundHTML(amount, true));
        }

        function quizAddFriend(person){
          if (!person) return;
          if (!person.id) person.id = 'NEX-' + Math.floor(1000 + Math.random() * 9000);
          if (!quizFriends.some(f => f.id === person.id)) {
            quizFriends.push({ id: person.id, name: person.name, color: person.color, online: true, wins: 0, losses: 0 });
            pushInAppNotification('Friend added', person.name + ' was added to your quiz friends.');
            queueSaveUserState();
          }
        }

        function joinWeeklyQuizWithStake(amount){
          if (userCoins < amount) return;
          userCoins -= amount;
          quizStake = amount;
          quizCoinResult = null;
          quizCoinDelta = 0;
          saveProgress();
          closeChallengeModal();
          startQuizSession('weeklyQuiz', "Overview", 30);
        }

        // ---- Quiz session runner + rewards ----
        function startQuizSession(context, title, count, bank){
          const questions = shuffleArray(bank || dailyQuizBank).slice(0, count).map(q => Object.assign({ meta: title }, q));
          examTest = { title, questions };
          examContext = context;
          examTimerSeconds = 30;
          examMode = 'timed';
          examQIndex = 0;
          examCardOpenIndex = null;
          examAnswers = {};
          if (typeof resetExamGradingState === 'function') resetExamGradingState();
          examMarked = {};
          examLocked = {};
          examTimerHidden = false;
          examDirectionsOpen = false;
          examStage = 'take';
          examResultTab = 'overview';
          examQuestionPickerOpen = false;
          quizTurn = 'me';
          examCardOwner = {};
          quizOpponentAnswers = {};
          clearTimeout(opponentTurnTimer);

          const myToken = ++examLoadToken;
          const ov = document.getElementById('overlay');
          if (!ov) return;
          ov.classList.remove('hidden');
          ov.style.top = OVERLAY_TOP;
          ov.style.paddingTop = '';
          ov.style.bottom = '0';
          if (context === 'weeklyQuiz' || context === 'dailyQuiz') {
            pickRandomQuizBackground();
            applyQuizBackground();
            startQuizMusic();
          } else {
            clearQuizBackground();
            stopQuizMusic();
          }
          ov.innerHTML = examLoadingMarkup();

          let dots = 0;
          const dotTimer = setInterval(() => {
            const el = document.getElementById('exam-loading-text');
            if (!el || myToken !== examLoadToken) { clearInterval(dotTimer); return; }
            dots = (dots + 1) % 4;
            el.textContent = examLoadingLabel() + '.'.repeat(dots);
          }, 350);

          const EXAM_LOAD_MS = 1500;
          setTimeout(() => {
            clearInterval(dotTimer);
            if (myToken === examLoadToken) revealExamTake(myToken);
          }, EXAM_LOAD_MS);
        }

        function applyQuizRewards(correct, total, exitedEarly){
          const perQuestion = examContext === 'weeklyQuiz' ? 30 : 20;
          const perfect = total > 0 && correct === total;
          let earned = correct * perQuestion;
          if (perfect) earned += 50;
          quizPointsEarned = earned;
          quizWasPerfect = perfect;

          if (examContext === 'dailyQuiz') {
            userCoins += earned;
          } else {
            userPoints += earned;
          }
          if ((total ? correct / total : 0) >= 0.7) quizzesWon++;

          if (examContext === 'dailyQuiz') {
            const today = todayStr();
            if (lastDailyQuizDate !== today) {
              userStreak = lastDailyQuizDate === yesterdayStr() ? userStreak + 1 : 1;
              lastDailyQuizDate = today;
            }
          }

          if (examContext === 'weeklyQuiz' && quizStake > 0) {
            if (exitedEarly) {
              quizCoinResult = 'lose';
              quizCoinDelta = -quizStake;
            } else if (correct > quizOpponentScore) {
              quizCoinResult = 'win';
              quizCoinDelta = quizStake * 2;
              userCoins += quizCoinDelta;
            } else if (correct < quizOpponentScore) {
              quizCoinResult = 'lose';
              quizCoinDelta = -quizStake;
            } else {
              quizCoinResult = 'tie';
              quizCoinDelta = quizStake;
              userCoins += quizStake;
            }
            if (quizOpponent) {
              const friend = quizFriends.find(f => f.id === quizOpponent.id);
              if (friend) {
                if (quizCoinResult === 'win') friend.wins = (friend.wins || 0) + 1;
                else if (quizCoinResult === 'lose') friend.losses = (friend.losses || 0) + 1;
              }
            }
          } else {
            quizCoinResult = null;
            quizCoinDelta = 0;
          }

          const me = leaderboard.find(p => p.me);
          if (me) me.pts = userPoints;
          leaderboard.sort((a, b) => b.pts - a.pts);
          saveProgress();
        }

        function coinBadgeHTML(){
          return `
            <div class="flex items-center gap-1 font-bold text-white flex-shrink-0" style="background:linear-gradient(135deg,#f59e0b,#d97706);border-radius:9999px;padding:0.3rem 0.6rem;font-size:0.7rem;">
              <span class="text-amber-400">${Icon('coin','w-3.5 h-3.5')}</span> ${userCoins.toLocaleString()}
            </div>`;
        }



        // ---- Leaderboard + achievements ----




        function joinGameCodeLoadingHTML(){
          return `
            <div class="flex flex-col items-center text-center py-8">
              <div style="position:relative;width:48px;height:48px;" class="mb-4">
                <div style="position:absolute;inset:0;border-radius:9999px;background:conic-gradient(from 90deg, ${NAVY}, ${ROYAL} 45%, rgba(65,105,225,0.15) 45%, rgba(65,105,225,0.15) 100%);-webkit-mask:radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));mask:radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));animation:classroom-spin 0.9s linear infinite;"></div>
              </div>
              <div class="text-sm text-gray-500">Checking code…</div>
            </div>`;
        }

        // ---- Anti-cheat: lock screenshot of open question ----
        function lockOpenQuestionForScreenshot(){
          if ((examContext === 'weeklyQuiz' || examContext === 'dailyQuiz') && examCardOpenIndex !== null) {
            const lockedIndex = examCardOpenIndex;
            examLocked[lockedIndex] = true;
            closeFlashcard();
            pushInAppNotification('Question locked', 'A screenshot was detected, so this question is locked and won\'t count toward your score.');
            const resolvedCount = Object.keys(examAnswers).length + Object.keys(examLocked).filter(k => examAnswers[k] === undefined).length;
            if (examTest && resolvedCount === quizBoardTarget()) {
              if (examContext === 'dailyQuiz') finalizeDailyQuizSelection();
              finishExam();
              renderExamTake();
            }
            return true;
          }
          return false;
        }

        let visibilityHideTimer = null;
        document.addEventListener('visibilitychange', function(){
          if (document.hidden) {
            if (lockOpenQuestionForScreenshot()) return;
            clearTimeout(visibilityHideTimer);
            visibilityHideTimer = setTimeout(() => {
              if (document.hidden && examStage === 'take' && examTest) {
                finishExam(true);
                renderExamTake();
              }
            }, 1200);
          } else {
            clearTimeout(visibilityHideTimer);
          }
        });
        window.addEventListener('pagehide', function(){
          if (examStage === 'take' && examTest) finishExam(true);
        });
        document.addEventListener('keyup', function(e){
          if (e.key === 'PrintScreen') lockOpenQuestionForScreenshot();
        });
        window.addEventListener('blur', function(){
          setTimeout(() => {
            if (!document.hidden) lockOpenQuestionForScreenshot();
          }, 50);
        });

        let authPendingEmail = '';   

        const NEVER_EXPIRE_OTP_TRUST_EMAILS = ['dailytheraklick@gmail.com'];
        const AUTH_OTP_TRUST_DAYS = 7;
        // ---- Auth: login/OTP/complete-profile screens ----
        function authOtpTrustKey(email){
          return 'stitch_otp_trust_' + String(email || '').trim().toLowerCase();
        }
        function authIsDeviceTrusted(email){
          const normalized = String(email || '').trim().toLowerCase();
          if (NEVER_EXPIRE_OTP_TRUST_EMAILS.includes(normalized)) return true;
          try {
            const raw = localStorage.getItem(authOtpTrustKey(email));
            if (!raw) return false;
            const verifiedAt = parseInt(raw, 10);
            if (!verifiedAt) return false;
            return (Date.now() - verifiedAt) < AUTH_OTP_TRUST_DAYS * 24 * 60 * 60 * 1000;
          } catch (e) { return false; }
        }
        function authMarkDeviceTrusted(email){
          try { localStorage.setItem(authOtpTrustKey(email), String(Date.now())); } catch (e) {  }
        }

        function landingGoToAuth(mode){
          const landing = document.getElementById('landing-page');
          if (landing) landing.classList.add('landing-hidden');
          authShowLogin();
        }
        // games.js is the last script tag to load, but the landing page's Sign In/Register buttons
        // render (and become clickable) much earlier
        window.landingGoToAuth = landingGoToAuth;
        if (window.__pendingLandingAuthMode) {
          const pending = window.__pendingLandingAuthMode;
          window.__pendingLandingAuthMode = null;
          landingGoToAuth(pending);
        }

        function authBackToLanding(){
          authForgetPendingVerify();
          const landing = document.getElementById('landing-page');
          if (landing) landing.classList.remove('landing-hidden');
          authShowLogin();
        }

        // The Get Started panel is vertically centered, and #auth-gate uses 100dvh which natively
        // tracks the OS keyboard's own slide animation frame by frame
        (function pinAuthGateHeight(){
          const gate = document.getElementById('auth-gate');
          if (!gate) return;
          const vv = window.visualViewport;
          // Height of the gate with the keyboard fully closed
          let restH = window.innerHeight;
          function isTyping(){
            const a = document.activeElement;
            return !!(a && gate.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName));
          }
          function applyStableHeight(){
            const h = vv ? vv.height : window.innerHeight;
            if (!isTyping() && Math.abs(window.innerHeight - h) < 60) {
              restH = h;
              gate.style.height = h + 'px';
            }
          }
          window.__authApplyStable = applyStableHeight;
          function dropNow(){
            if (window.__authResetLift) window.__authResetLift();
            gate.style.transition = 'none';
            gate.style.height = restH + 'px';
            gate.scrollTop = 0;
            try { window.scrollTo(0, 0); } catch (e) {}
          }
          // Height of the phone background artwork (see #auth-gate::before in styles.css)
          function applyBgHeight(){
            if (isTyping()) return;
            const h = Math.round(Math.max(window.innerHeight, vv ? vv.height : 0));
            if (h > 0) gate.style.setProperty('--auth-bg-h', h + 'px');
          }
          function applyStableAll(){ applyStableHeight(); applyBgHeight(); }
          applyStableAll();
          window.addEventListener('resize', applyStableAll);
          window.addEventListener('orientationchange', function(){ setTimeout(applyStableAll, 300); });

          // Lift the focused field above the keyboard. The card is centred with nothing to scroll,
          // so nudge the whole card up by however much the keyboard covers.
          const inner = gate.querySelector('.auth-scroll-inner');
          let liftPx = 0;
          function setLift(px){
            liftPx = Math.max(0, Math.round(px));
            if (!inner) return;
            inner.style.transition = 'transform .12s ease-out';
            inner.style.transform = liftPx ? 'translateY(-' + liftPx + 'px)' : '';
          }
          function resetLiftNow(){
            liftPx = 0;
            if (!inner) return;
            inner.style.transition = 'none';
            inner.style.transform = '';
          }
          window.__authResetLift = resetLiftNow;
          // The app switches on the VirtualKeyboard API (overlaysContent), so in many browsers the page
          // never resizes when the keyboard opens -- read the keyboard's own height as well
          function kbHeight(){
            const v = window.visualViewport;
            let h = v ? Math.max(0, window.innerHeight - v.height - v.offsetTop) : 0;
            const k = navigator.virtualKeyboard;
            if (k && k.boundingRect) h = Math.max(h, Math.round(k.boundingRect.height || 0));
            return h;
          }
          function liftFocusedField(){
            const t = document.activeElement;
            if (!t || !gate.contains(t) || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
            // Email entry page: authKeyboardLift (bottom of games.js) lifts the whole page so the Continue pill shows too
            if (t.id === 'auth-m-entry-email' || t.id === 'auth-ve-email') { if (liftPx) resetLiftNow(); return; }
            const covered = kbHeight();
            const visibleBottom = window.innerHeight - covered;
            if (covered < 80) { if (liftPx) resetLiftNow(); return; }
            const margin = 16;
            const overflow = t.getBoundingClientRect().bottom - (visibleBottom - margin);
            // overflow is measured with the current lift applied, so add/subtract it to get the target
            setLift(liftPx + overflow);
          }
          document.addEventListener('focusin', function(e){
            if (!gate.contains(e.target) || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            [0, 80, 180, 320, 520].forEach(function(ms){ setTimeout(liftFocusedField, ms); });
          });
          if (vv) {
            vv.addEventListener('resize', function(){
              // keyboard fully gone -> card drops at once, in step with the keyboard
              if (kbHeight() < 60) { resetLiftNow(); return; }
              liftFocusedField();
            });
            vv.addEventListener('scroll', liftFocusedField);
          }
          if (navigator.virtualKeyboard) {
            navigator.virtualKeyboard.addEventListener('geometrychange', function(){
              if (kbHeight() < 60) resetLiftNow(); else liftFocusedField();
            });
          }
          // Keyboard dismissed by tapping away / Done / Go: drop immediately
          document.addEventListener('focusout', function(e){
            if (!gate.contains(e.target) || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            const next = e.relatedTarget;
            if (next && gate.contains(next) && /^(INPUT|TEXTAREA)$/.test(next.tagName)) return;
            dropNow();
          });
          // Keyboard dismissed with the back gesture: the field stays focused and no blur fires,
          // so watch the viewport grow back and treat that as keyboard closed.
          if (vv) {
            let lastVvH = vv.height;
            let closeTimer = null;
            const KEYBOARD_CLOSE_DEBOUNCE_MS = 140;
            const NEAR_FULL_HEIGHT_SLOP = 60;
            vv.addEventListener('resize', function(){
              const grew = vv.height > lastVvH + 60;
              const coveredNow = window.innerHeight - vv.height;
              lastVvH = vv.height;
              if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
              if (!(grew && coveredNow < NEAR_FULL_HEIGHT_SLOP)) return;
              closeTimer = setTimeout(function(){
                closeTimer = null;
                const stillLooksClosed = (window.innerHeight - vv.height) < NEAR_FULL_HEIGHT_SLOP;
                if (!stillLooksClosed) return;
                if (isTyping()) { try { document.activeElement.blur(); } catch (err) {} }
                dropNow();
                applyBgHeight();
              }, KEYBOARD_CLOSE_DEBOUNCE_MS);
            });
          }
          // Keyboard put away with its own hide button / back gesture: the box keeps focus and, because the
          // keyboard overlays the page, the viewport may not report anything. Watch the keyboard height itself
          // so the page comes back down together with the keyboard instead of waiting for a tap.
          (function watchKeyboardClose(){
            let wasOpen = false, timer = null;
            function check(){
              const h = kbHeight();
              if (h >= 80) { wasOpen = true; return; }
              if (wasOpen && h < 60) {
                wasOpen = false;
                if (isTyping()) { try { document.activeElement.blur(); } catch (err) {} }
                dropNow();
                applyBgHeight();
              }
            }
            document.addEventListener('focusin', function(e){
              if (!gate.contains(e.target) || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
              if (!timer) timer = setInterval(check, 120);
            });
            document.addEventListener('focusout', function(){
              setTimeout(function(){
                if (!isTyping() && timer) { clearInterval(timer); timer = null; wasOpen = false; }
              }, 60);
            });
            if (vv) vv.addEventListener('resize', check);
            if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', check);
          })();
        })();

        function authHideAllPanels(){
          const gateEl = document.getElementById('auth-gate');
          if (gateEl) gateEl.classList.remove('auth-cp-card');
          if (gateEl) { if (window.__authApplyStable) window.__authApplyStable(); else gateEl.style.removeProperty('height'); }
          ['auth-panel-login','auth-panel-verify','auth-panel-complete-profile'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('active');
          });
        }
        // Focuses the email field on the login/Get Started panel
        function authFocusEmailField(){
          const el = document.getElementById('auth-li-email');
          if (el) el.focus();
        }
        // Single onboarding progress bar (#authStepBar), shown on the same row as the back arrow
        // during "Almost there" and the "What brings you here" stages
        function setAuthProgress(segIndex, pct){
          const bar = document.getElementById('authStepBar');
          if (!bar) return;
          bar.classList.remove('seg');
          if (segIndex === null || segIndex === undefined) { bar.classList.remove('show'); return; }
          const START = 12;
          const total = segIndex > 0 ? Math.min(100, START + (Math.max(0, Math.min(100, pct)) * (100 - START)) / 100) : START;
          bar.classList.add('show');
          const fill = document.getElementById('authStepBarFill');
          if (fill) fill.style.width = total + '%';
          bar.setAttribute('aria-valuenow', String(Math.round(total)));
        }
        // Onboarding progress as segments (one per page) instead of one continuous bar
        function setAuthSegments(cur, total){
          const bar = document.getElementById('authStepBar');
          if (!bar) return;
          let row = document.getElementById('authSegRow');
          if (!row) { row = document.createElement('div'); row.id = 'authSegRow'; row.className = 'auth-seg-row'; bar.appendChild(row); }
          row.innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < cur ? 'f' : ''}"></i>`).join('');
          bar.classList.add('show', 'seg');
          bar.setAttribute('aria-valuenow', String(Math.round(cur / total * 100)));
        }
        function authOnboardingTotal(){ return 1; }
        function authShowLogin(){
          if (window.__stitchInApp) return;
          authHideAllPanels();
          document.getElementById('auth-panel-login').classList.add('active');
          const loginErr = document.getElementById('auth-login-error');
          if (loginErr) loginErr.classList.remove('show');
          document.getElementById('authHeadTitle').textContent = 'Get Started';
          document.getElementById('authHeadSub').textContent = 'Welcome to the Stittch community';
          document.getElementById('authBackBtn').style.display = 'none';
          document.getElementById('authBackToLandingBtn').style.display = 'flex';
          document.getElementById('auth-gate').classList.remove('auth-compact-mode');
          document.getElementById('auth-gate').classList.remove('auth-verify-mode');
          document.getElementById('auth-gate').classList.remove('auth-photo-stage');
          document.getElementById('auth-gate').classList.remove('auth-verify-entry');
          document.getElementById('auth-gate').classList.remove('auth-email-back');
          document.getElementById('auth-gate').classList.remove('auth-email-mode');
          const eyebrow = document.getElementById('authEyebrow');
          if (eyebrow) eyebrow.textContent = 'YOUR WORKSPACE AWAITS';
          setAuthProgress(null);
        }
        // Some mobile browsers (in-app / custom tabs especially) don't shrink the page when the
        // keyboard opens, so the Verify button ends up hidden behind it
        function authFitVerifyToKeyboard(){
          const gate = document.getElementById('auth-gate');
          if (!gate) return;
          const vv = window.visualViewport;
          const verifyActive = gate.classList.contains('auth-verify-mode') && !gate.classList.contains('auth-hidden');
          if (!vv || !verifyActive) { gate.style.removeProperty('height'); return; }
          const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
          if (covered > 80) {
            gate.style.height = vv.height + 'px';
            const cta = document.querySelector('#auth-panel-verify .auth-cta');
            if (cta) setTimeout(() => cta.scrollIntoView({ block: 'end', behavior: 'smooth' }), 60);
          } else {
            gate.style.removeProperty('height');
          }
        }
        if (window.visualViewport && !window.__authVvBound) {
          window.__authVvBound = true;
          window.visualViewport.addEventListener('resize', authFitVerifyToKeyboard);
          if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', authFitVerifyToKeyboard);
        }
        // The verify-your-email step is remembered for this tab (sessionStorage) so that if the
        // page gets reloaded while the person is off checking their inbox
        // "Continue with email" (phone): opens the code page with an email field on top, so the email and
        // the code are done on the same page. Nothing is remembered or sent until "Send code".
        function authOpenEmailEntry(){
          if (window.__stitchInApp) return;
          authForgetPendingVerify();
          authPendingEmail = '';
          authHideAllPanels();
          document.getElementById('auth-panel-verify').classList.add('active');
          document.getElementById('authHeadTitle').textContent = 'Verify your email';
          document.getElementById('authHeadSub').textContent = 'Enter your email to get a code';
          setAuthProgress(null);
          document.getElementById('authBackBtn').style.display = 'flex';
          document.getElementById('authBackToLandingBtn').style.display = 'none';
          const gate = document.getElementById('auth-gate');
          gate.classList.add('auth-compact-mode'); gate.classList.remove('auth-photo-stage');
          gate.classList.add('auth-verify-mode'); gate.classList.add('auth-verify-entry');
          const eyebrow = document.getElementById('authEyebrow');
          if (eyebrow) eyebrow.textContent = 'ONE MORE STEP';
          const banner = document.querySelector('#auth-panel-verify .auth-info-banner');
          if (banner) banner.textContent = 'Enter your email and we will send you a 6-digit code.';
          const ve = document.getElementById('auth-ve-error'); if (ve) ve.classList.remove('show');
          const verr = document.getElementById('auth-verify-error'); if (verr) verr.classList.remove('show');
          authOtpSet('');
          authStopResendCountdown();
          // carry over an email already typed on the first screen (desktop-style field), if any
          const prev = document.getElementById('auth-li-email');
          const inp = document.getElementById('auth-ve-email');
          if (inp && prev && prev.value && !inp.value) inp.value = prev.value;
          setTimeout(() => { if (inp) inp.focus(); }, 60);
        }
        function authVerifySendCode(){
          const inp = document.getElementById('auth-ve-email');
          const err = document.getElementById('auth-ve-error');
          const email = inp ? inp.value.trim() : '';
          if (!email) { if (err) err.classList.remove('show'); if (inp) inp.focus(); return; }
          if (!isValidEmail(email)) { if (err) { err.textContent = 'Enter a valid email address (e.g. name@example.com).'; err.classList.add('show'); } return; }
          if (!getSupabaseClient()) { if (err) { err.textContent = 'Sign-in backend is not configured yet.'; err.classList.add('show'); } return; }
          if (err) err.classList.remove('show');
          if (inp) inp.blur();
          // same path as before: remembers the email, sends the code, starts the resend timer
          authShowVerify(email);
        }
        // Phone "Continue with email" page: when the keyboard is put away (the email box loses focus) the page
        // goes back to the first screen with Continue with Google / Continue with email. Whatever was typed
        // is kept. Tapping Send code (or pressing Enter) does not count as putting the keyboard away.
        document.addEventListener('pointerdown', function(e){
          if (e.target && e.target.closest && e.target.closest('#auth-ve-send')) { window.__authVeSending = true; setTimeout(function(){ window.__authVeSending = false; }, 1200); }
        }, true);
        document.addEventListener('focusout', function(e){
          if (!e.target || e.target.id !== 'auth-ve-email') return;
          setTimeout(function(){
            const gate = document.getElementById('auth-gate');
            const inp = document.getElementById('auth-ve-email');
            if (!gate || !inp || window.__authVeSending) return;
            if (gate.classList.contains('auth-hidden') || !gate.classList.contains('auth-verify-entry')) return;
            if (document.activeElement === inp) return;
            const prev = document.getElementById('auth-li-email');
            if (prev && inp.value) prev.value = inp.value;
            authShowLogin();
            // the Continue with email button turns into the email box + Send code
            gate.classList.add('auth-email-back');
            const pi = document.getElementById('auth-m-pill-email'); if (pi) pi.value = inp.value || '';
          }, 250);
        });
        // Tapping the email box on the first screen opens the email page (second page) and the typing happens there,
        // so the first screen never shifts up for the keyboard
        function authPillOpen(e){
          if (e && e.preventDefault) e.preventDefault();
          const gate = document.getElementById('auth-gate');
          if (!gate || gate.classList.contains('auth-verify-entry')) return;
          const pi = document.getElementById('auth-m-pill-email');
          const li = document.getElementById('auth-li-email');
          if (li && pi && pi.value) li.value = pi.value;
          authOpenEmailEntry();
          const ve = document.getElementById('auth-ve-email');
          if (ve) { ve.focus(); try { const n = ve.value.length; ve.setSelectionRange(n, n); } catch (x) {} }
        }
        function authPillSend(){
          const inp = document.getElementById('auth-m-pill-email');
          const email = inp ? inp.value.trim() : '';
          if (!email) { authPillOpen(); return; }
          if (!isValidEmail(email)) { authPillOpen(); return; }
          if (!getSupabaseClient()) { authPillOpen(); return; }
          authShowVerify(email);
        }
        const AUTH_PENDING_VERIFY_KEY = 'stitch_pending_verify_email';
        function authRememberPendingVerify(email){
          try { sessionStorage.setItem(AUTH_PENDING_VERIFY_KEY, String(email || '')); } catch (e) {}
        }
        function authForgetPendingVerify(){
          try { sessionStorage.removeItem(AUTH_PENDING_VERIFY_KEY); } catch (e) {}
        }
        function authIsVerifyScreenActive(){
          const panel = document.getElementById('auth-panel-verify');
          const gate = document.getElementById('auth-gate');
          return !!(panel && panel.classList.contains('active') && gate && !gate.classList.contains('auth-hidden'));
        }
        // A sign-in is under way: index.html does not play the opening splash when the person comes back to finish it
        function authSigningMark(on){ try { if (on) localStorage.setItem('stitchAuthAt', String(Date.now())); else localStorage.removeItem('stitchAuthAt'); } catch (e) {} }
        function authShowVerify(email, restoring){
          authSigningMark(true);
          if (window.__stitchInApp) return;
          authPendingEmail = email;
          authRememberPendingVerify(email);
          authHideAllPanels();
          document.getElementById('auth-panel-verify').classList.add('active');
          document.getElementById('authHeadTitle').textContent = 'Verify your email';
          document.getElementById('authHeadSub').textContent = 'Enter the code we sent to ' + email;
          setTimeout(authSugRefresh, 300);
          setAuthProgress(null);
          document.getElementById('authBackBtn').style.display = 'flex';
          document.getElementById('authBackToLandingBtn').style.display = 'none';
          document.getElementById('auth-gate').classList.add('auth-compact-mode'); document.getElementById('auth-gate').classList.remove('auth-photo-stage');
          // Simple, un-decorated verify screen: no big brand logo, no gradient hero title, and (see
          // auth-verify-mode CSS) pinned near the top of the viewport instead of vertically
          document.getElementById('auth-gate').classList.add('auth-verify-mode');
          document.getElementById('auth-gate').classList.remove('auth-verify-entry');
          const infoBanner = document.querySelector('#auth-panel-verify .auth-info-banner');
          if (infoBanner) infoBanner.innerHTML = 'Enter the 6-digit code we sent to <span id="auth-verify-email-label">you</span>.';
          const eyebrow = document.getElementById('authEyebrow');
          if (eyebrow) eyebrow.textContent = 'ONE MORE STEP';
          document.getElementById('auth-verify-error').classList.remove('show');
          const emailLabel = document.getElementById('auth-verify-email-label');
          if (emailLabel) emailLabel.textContent = email;
          authOtpSet('');
          // When restoring after a reload the code was already sent -- don't email another one.
          if (!restoring) { authSendOtp(); authStartResendCountdown(); }
          else { authStopResendCountdown(); authOtpRestore(email); }
          setTimeout(() => { const first = document.getElementById('auth-otp'); if (first) first.focus(); }, 50);
        }
        // Desktop: "Almost there" sits in the same centred card as Get Started / Verify code
        // (verify-mode look); phones keep the full-screen page.
        function authApplyProfileCard(){
          const gate = document.getElementById('auth-gate');
          const panel = document.getElementById('auth-panel-complete-profile');
          if (!gate || !panel) return;
          const on = panel.classList.contains('active') && window.matchMedia('(min-width:1100px)').matches;
          gate.classList.toggle('auth-cp-card', on);
          // Only while "Almost there" is open: a resize (the phone keyboard closing) must never take the phone design off the code page
          if (panel.classList.contains('active')) gate.classList.toggle('auth-verify-mode', on);
        }
        window.addEventListener('resize', authApplyProfileCard);
        // Shown once, right after the email code is verified, only when this email has no existing
        // Stittch account yet (see authCheckNeedsProfileSetup)
        function authShowCompleteProfile(){
          if (window.__stitchInApp) return;
          // A first-time account: its first Home open skips the shimmer skeleton (see renderFeed).
          window.__stitchFreshSignup = true;
          authMarkOnboardingPending();
          // Never leave the "Signing you in" skeleton cover up in front of onboarding
          try { hideAuthTransitionLoading(true); } catch (e) {}
          authForgetPendingVerify();
          authHideAllPanels();
          document.getElementById('auth-panel-complete-profile').classList.add('active');
          authSetCpBusy(false);
          const err = document.getElementById('auth-complete-profile-error');
          if (err) err.classList.remove('show');
          document.getElementById('authHeadTitle').textContent = 'Almost there';
          document.getElementById('authHeadSub').textContent = "Tell us a little about you to set up your profile.";
          document.getElementById('authBackBtn').style.display = 'flex';
          document.getElementById('authBackToLandingBtn').style.display = 'none';
          document.getElementById('auth-gate').classList.add('auth-compact-mode'); document.getElementById('auth-gate').classList.remove('auth-photo-stage');
          document.getElementById('auth-gate').classList.remove('auth-verify-mode');
          authApplyProfileCard();
          const eyebrow = document.getElementById('authEyebrow');
          if (eyebrow) eyebrow.textContent = '';
          // Finish saves the profile and opens Home, so there is no progress to show on this page
          setAuthProgress(null);
          setTimeout(() => { const first = document.getElementById('auth-cp-fname'); if (first) first.focus(); }, 50);
        }
        // Shown once, right after Complete Profile, so the Career Space "post or explore" question
        // gets answered during onboarding. Reuses the form in jobs.js.
        let authPosterAppStageIdx = 0;
        // A photo picked on the explore/network path is uploaded at final submit (once we know the
        // account exists), not the instant it's picked
        let authPendingPhotoBlob = null;
        // ---- "What brings you here?" chip picker ----
        // Posting and selling are applied for later, from Career Space (not during sign-up)
        const AUTH_INTENT_GROUPS = [
          { title: 'Using Stittch', items: [['explore','Explore','search'],['network','Network','users']] }
        ];
        const AUTH_POST_KEYS = ['jobs','internships','scholarships','courses','others'];
        const AUTH_PAID_KEYS = ['paidcourses','paidclasses','paidmeetings','paidsessions'];
        let authIntentPicks = new Set();
        function authPaidViaChips(){ return AUTH_PAID_KEYS.some(k => authIntentPicks.has(k)); }
        function authApplyIntentPicks(){
          const picks = authIntentPicks;
          const wantsPaid = authPaidViaChips();
          const wantsPost = wantsPaid || AUTH_POST_KEYS.some(k => picks.has(k));
          posterAppDraft.intent = wantsPost ? 'post' : (picks.has('network') && !picks.has('explore') ? 'network' : 'explore');
          posterAppDraft.interests = Array.from(picks);
          posterAppDraft.sellPaid = wantsPaid;
          if (wantsPaid) {
            const course = picks.has('paidcourses');
            const live = picks.has('paidclasses') || picks.has('paidmeetings') || picks.has('paidsessions');
            posterAppDraft.paidType = course && live ? 'both' : (course ? 'courses' : 'meetings');
          } else {
            posterAppDraft.paidType = '';
          }
        }
        function authToggleIntentPick(key){
          if (authIntentPicks.has(key)) authIntentPicks.delete(key); else authIntentPicks.add(key);
          authApplyIntentPicks();
          authPosterAppStageIdx = 0;
          authRenderPosterAppStage();
          const errEl = document.getElementById('auth-poster-app-error');
          if (errEl) errEl.classList.remove('show');
        }
        function authPosterAppStages(){
          // The 'post' path collects everything an admin needs to review and verify a listing poster
          // Sign-up is just this one question: no photo step and no posting application here
          return ['intent'];
          // eslint-disable-next-line no-unreachable
          if (posterAppDraft.intent !== 'post') return ['intent'];
          // Same paid-courses question and follow-ups as the in-app form (posterAppStages in
          // jobs.js): right after the description, before any documents are requested
          const viaChips = authPaidViaChips();
          const list = ['intent', 'role', 'bizname', 'bizestablished', 'bizcategory', 'bizwebsite', 'bizdesc'];
          if (!viaChips) list.push('paidchoice');
          if (posterAppDraft.sellPaid) list.push(...PAID_SELLER_STAGES.filter(st => !(viaChips && st === 'paidtype')));
          list.push('bizdoc', 'iddoc', 'consent', 'photo');
          return list;
        }
        // Questions are grouped into pages so related ones share a screen. Stage ids are the same,
        // a page just renders and checks several at once.
        function authPosterAppPages(){
          const st = authPosterAppStages();
          const pages = [];
          const has = id => st.indexOf(id) >= 0;
          const add = (id, stages, extra) => { const list = stages.filter(has); if (list.length) pages.push(Object.assign({ id, stages: list }, extra || {})); };
          add('intent', ['intent'], { kicker: 'Your goals' });
          add('role', ['role'], { kicker: 'About you' });
          add('business', ['bizname', 'bizestablished', 'bizcategory', 'bizwebsite', 'bizdesc'], { kicker: 'Your business', title: 'Tell us about it', sub: 'A few details about what you do.' });
          add('paidchoice', ['paidchoice']);
          add('paidsell', ['paidtype', 'paidprice', 'paidplan'], { kicker: 'Paid selling', title: 'What will you sell?', sub: 'A few quick questions about your paid listings.' });
          add('paidpay', ['paidpay', 'paidpayout'], { kicker: 'Paid selling', title: 'How you get paid', sub: 'Payment plan and withdrawals.' });
          add('paidconfirm', ['paidconfirm']);
          add('verify', ['bizdoc', 'iddoc'], { kicker: 'Verify', title: "Prove it's really you", sub: 'Two quick uploads. An admin reviews them before you are approved.' });
          add('review', ['consent'], { kicker: 'Review', title: 'Looks good?', sub: 'Check your details, then agree and continue.' });
          add('photo', ['photo'], { kicker: 'Your photo' });
          return pages;
        }
        function authCurrentPage(){
          const pages = authPosterAppPages();
          return pages[Math.min(Math.max(authPosterAppStageIdx, 0), pages.length - 1)];
        }
        function authPosterAppGoTo(id){
          const i = authPosterAppPages().findIndex(pg => pg.id === id);
          if (i >= 0) { authPosterAppStageIdx = i; authRenderPosterAppStage(); }
        }
        function authPosterAppSummaryHTML(){
          const d = posterAppDraft;
          const cat = ((typeof POSTER_CATEGORY_OPTIONS !== 'undefined' ? POSTER_CATEGORY_OPTIONS : []).find(o => o[0] === d.businessCategory) || [])[1] || '-';
          const row = (label, value, page) => `<div class="pa-sumrow"><span class="pa-sumlab">${label}</span><span class="pa-sumval">${value}</span><a href="#" onclick="authPosterAppGoTo('${page}'); return false;" class="pa-edit">Edit</a></div>`;
          const ok = v => v ? '<span style="color:#16a34a;">Uploaded</span>' : '<span style="color:#e11d48;">Missing</span>';
          const selling = d.sellPaid ? (d.paidType === 'both' ? 'Paid courses and meetings' : d.paidType === 'courses' ? 'Paid courses' : 'Paid meetings') : 'Opportunities only';
          return `<div style="margin-bottom:16px;">
            ${row('Business', escapeHtml(d.businessName || '-'), 'business')}
            ${row('Category', escapeHtml(cat), 'business')}
            ${row('Selling', selling, d.sellPaid ? 'paidsell' : 'business')}
            ${row('Documents', ok(d.businessDocumentFile && d.idDocumentFile), 'verify')}
          </div>`;
        }
        const authIsPaidStage = (stage) => typeof stage === 'string' && stage.indexOf('paid') === 0;
        function authPosterAppStageHTML(stage){
          // Paid-courses pages are shared with the in-app form so the questions never drift apart.
          if (authIsPaidStage(stage) && typeof posterAppStageHTML === 'function') return posterAppStageHTML(stage);
          const d = posterAppDraft;
          if (stage === 'role') {
            // Same shadowed, icon chips as "What brings you here?" (stitchChipRowHTML in jobs.js);
            // they wrap onto as many rows as needed.
            return `<div class="mb-2">${stitchChipRowHTML(POSTER_ROLE_OPTIONS, k => d.role===k, 'authSetPosterAppRole')}</div>`;
          }
          if (stage === 'bizname') {
            return `
              <div class="mb-2">
                <input type="text" id="auth-bizname-input" oninput="updatePosterAppField('businessName', this.value)" placeholder="e.g. Acme Design Studio" value="${escapeHtml(d.businessName || '')}" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm outline-none">
              </div>`;
          }
          if (stage === 'bizestablished') {
            // Typed in a fixed DD/MM/YYYY format (slashes added as they type) instead of the native
            // date picker
            return `
              <div class="mb-2">
                ${posterAppEstablishedInputHTML('auth-bizestablished-input', 'authPosterAppNext()')}
              </div>`;
          }
          if (stage === 'bizcategory') {
            return `<div class="mb-2">${stitchChipRowHTML(POSTER_CATEGORY_OPTIONS, k => d.businessCategory===k, 'authSetPosterAppCategory', true)}</div>`;
          }
          if (stage === 'bizwebsite') {
            return `
              <div class="mb-2">
                <input type="url" id="auth-bizwebsite-input" oninput="updatePosterAppField('businessWebsite', this.value)" placeholder="e.g. yourbusiness.com" value="${escapeHtml(d.businessWebsite || '')}" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm outline-none">
                <a href="#" onclick="authPosterAppNext(); return false;" style="font-size:12px;color:#9ca3af;display:block;margin-top:10px;">Skip for now</a>
              </div>`;
          }
          if (stage === 'bizdesc') {
            const wc = posterAppWordCount(d.businessInfo);
            const counterColor = wc >= POSTER_APP_BIZDESC_MIN_WORDS ? '#16a34a' : '#e11d48';
            return `
              <div class="mb-2">
                <textarea id="auth-bizdesc-textarea" maxlength="3000" oninput="updatePosterAppField('businessInfo', this.value); const n=posterAppWordCount(this.value); const c=document.getElementById('auth-bizdesc-counter'); if(c){ c.textContent = n + '/${POSTER_APP_BIZDESC_MIN_WORDS} words minimum'; c.style.color = n>=${POSTER_APP_BIZDESC_MIN_WORDS} ? '#16a34a' : '#e11d48'; }" placeholder="Describe your business and what you'll be posting -- at least ${POSTER_APP_BIZDESC_MIN_WORDS} words." rows="6" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm outline-none resize-none">${escapeHtml(d.businessInfo)}</textarea>
                <div id="auth-bizdesc-counter" class="text-right" style="font-size:11px;margin-top:4px;color:${counterColor};">${wc}/${POSTER_APP_BIZDESC_MIN_WORDS} words minimum</div>
              </div>`;
          }
          if (stage === 'bizdoc') {
            return `
              ${posterAppUploadTileHTML({ label: 'Business document', inputId: 'auth-bizdoc-file-input', onSelect: 'authHandleBizDocSelected', onRemove: 'authRemoveBizDoc', file: d.businessDocumentFile, previewUrl: d.businessDocumentPreviewUrl, accept: 'image/*,.pdf', hint: 'A registration certificate, permit, receipt, invoice, or anything else that shows your business is real -- required.' })}`;
          }
          if (stage === 'photo') {
            return `
              <div class="mb-2 flex flex-col items-center gap-3" style="min-height:calc(100dvh - 300px);justify-content:center;">
                <div id="auth-photo-circle" class="auth-tap" role="button" tabindex="0" aria-label="Add a photo" onclick="document.getElementById('auth-photo-file-input').click()" style="width:112px;height:112px;border-radius:9999px;overflow:hidden;background:#fff;border:1.5px dashed #b9d4f7;box-sizing:border-box;display:flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;-webkit-tap-highlight-color:transparent;">
                  <img alt="Profile photo" id="auth-photo-preview-img" src="" style="display:none;width:100%;height:100%;object-fit:cover;">
                  <span id="auth-photo-placeholder-icon" style="color:#9ca3af;">${Icon('camera','w-8 h-8')}</span>
                </div>
                <input type="file" accept="image/*" id="auth-photo-file-input" class="hidden" onchange="authHandlePhotoSelected(this)">
                
              </div>`;
          }
          if (stage === 'iddoc') {
            // Country is free text
            return `
              <div class="mb-2">
                <label class="pa-lab">Country that issued your ID</label>
                <input type="text" id="auth-idcountry-input" maxlength="2" autocapitalize="characters" oninput="this.value=this.value.toUpperCase(); updatePosterAppField('idCountry', this.value)" placeholder="e.g. GH, NG, US" value="${escapeHtml(d.idCountry || '')}" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm outline-none mb-3">
                <label class="pa-lab">Document type</label>
                <select id="auth-idtype-input" onchange="updatePosterAppField('idType', this.value)" class="w-full bg-gray-100 border border-gray-300 rounded-2xl px-4 py-3 text-sm outline-none mb-3">
                  ${POSTER_ID_TYPE_OPTIONS.map(t => `<option value="${escapeHtml(t)}" ${d.idType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
                ${posterAppUploadTileHTML({ label: 'Front Side', inputId: 'auth-iddoc-front-input', onSelect: 'authHandleIdFrontSelected', onRemove: 'authRemoveIdFront', file: d.idDocumentFile, previewUrl: d.idDocumentFrontPreviewUrl })}
                ${posterAppUploadTileHTML({ label: 'Back Side', inputId: 'auth-iddoc-back-input', onSelect: 'authHandleIdBackSelected', onRemove: 'authRemoveIdBack', file: d.idDocumentBackFile, previewUrl: d.idDocumentBackPreviewUrl, hint: 'Skip if your document type has no back, e.g. a passport.' })}
                ${posterAppUploadTileHTML({ label: 'Proof of Residence (optional)', inputId: 'auth-proof-input', onSelect: 'authHandleProofOfResidenceSelected', onRemove: 'authRemoveProofOfResidence', file: d.proofOfResidenceFile, previewUrl: d.proofOfResidencePreviewUrl, hint: 'A utility bill, bank statement, or tenancy agreement can help speed up review.' })}
              </div>`;
          }
          if (stage === 'selfie') {
            // Automated liveness + face-match (Smile ID)
            return `
              <div class="mb-2">
                ${posterAppUploadTileHTML({ label: 'Selfie', inputId: 'auth-selfie-input', onSelect: 'authHandleSelfieSelected', onRemove: 'authRemoveSelfie', file: d.selfieFile, previewUrl: d.selfiePreviewUrl, accept: 'image/*', capture: 'user', live: true, hint: 'Face the camera in good light, with your whole face visible and no sunglasses or hats.' })}
                <div style="font-size:11px;color:#9ca3af;margin-top:4px;">This is only used to confirm it's really you -- we automatically check that it's a live photo and that it matches the ID you just submitted.</div>
              </div>`;
          }
          if (stage === 'consent') {
            // Same markup as the in-app "Apply to post" consent, but links to the pre-login
            // Terms/Privacy modals since the overlay system isn't there yet.
            return typeof posterAppConsentHTML === 'function'
              ? posterAppConsentHTML('auth-poster-app-consent-checkbox', 'setPosterAppConsent(this.checked)', "authShowTerms(true)", "openFooterInfo('privacy', true)")
              : '';
          }
          // stage === 'intent': multi-select chips by section. Picking "Post" or "Paid" switches
          // to the poster path and pre-fills the paid-seller answers.
          return `
            <div class="mb-2 auth-intent-chips">
              ${AUTH_INTENT_GROUPS.map(g => `
                <div class="auth-intent-group">
                  <div class="auth-intent-group-title">${g.title}</div>
                  <div class="auth-intent-row">
                    ${g.items.map(([key, label, icon]) => `
                      <button type="button" aria-pressed="${authIntentPicks.has(key)}" onclick="authToggleIntentPick('${key}')" class="auth-intent-chip ${authIntentPicks.has(key) ? 'on' : ''}">
                        ${Icon(icon, 'w-4 h-4')}<span>${label}</span>
                      </button>
                    `).join('')}
                  </div>
                  ${g.note ? `<div class="auth-intent-note">${g.note}</div>` : ''}
                </div>
              `).join('')}
            </div>`;
        }
        function authPosterAppStageSub(stage){
          if (authIsPaidStage(stage) && typeof posterAppStageSub === 'function') return posterAppStageSub(stage);
          if (stage === 'role') return 'Which best describes you?';
          if (stage === 'bizname') return "What's your business called?";
          if (stage === 'bizestablished') return 'When was it established?';
          if (stage === 'bizcategory') return 'What category fits best?';
          if (stage === 'bizwebsite') return 'Website or social link (optional)';
          if (stage === 'bizdesc') return `Describe it -- at least ${POSTER_APP_BIZDESC_MIN_WORDS} words, required`;
          if (stage === 'bizdoc') return 'Anything that proves your business is real, required';
          if (stage === 'photo') return 'Add a profile picture';
          if (stage === 'iddoc') return 'Submit a government-issued ID from any country';
          if (stage === 'selfie') return "A quick live selfie so we can confirm it's really you";
          if (stage === 'consent') return 'Just one more checkbox';
          return 'Pick everything that fits. You can change it later.';
        }
        // A fresh, playful headline per stage instead of a single static "One more thing" sitting
        // there for the whole poster-app flow
        function authPosterAppStageTitle(stage){
          if (authIsPaidStage(stage) && typeof posterAppStageTitle === 'function') return posterAppStageTitle(stage);
          if (stage === 'role') return 'Nice to meet you';
          if (stage === 'bizname') return "What's it called?";
          if (stage === 'bizestablished') return 'A little history';
          if (stage === 'bizcategory') return 'Pick your lane';
          if (stage === 'bizwebsite') return 'Got a link?';
          if (stage === 'bizdesc') return 'In your own words';
          if (stage === 'bizdoc') return 'Paperwork, but quick';
          if (stage === 'photo') return 'Show your face';
          if (stage === 'iddoc') return 'Last one, promise';
          if (stage === 'selfie') return 'Last one, promise';
          if (stage === 'consent') return 'Almost there';
          return 'What brings you here?';
        }
        let authLastRenderedPageId = '';
        function authRenderPosterAppStage(){
          const pages = authPosterAppPages();
          authPosterAppStageIdx = Math.min(Math.max(authPosterAppStageIdx, 0), pages.length - 1);
          const page = pages[authPosterAppStageIdx];
          const stage = page.stages[0];
          const multi = page.stages.length > 1;
          const LABELS = { bizname: 'Business name', bizestablished: 'Established', bizcategory: 'Category', bizwebsite: 'Website or social link (optional)', bizdesc: 'In your own words', paidtype: 'Type', paidprice: 'Roughly what will most listings cost?', paidplan: 'Tell us what you will post', paidpay: '', paidpayout: 'Where should it go?' };
          const container = document.getElementById('auth-poster-app-form-container');
          // Keep the scroll position when only the content inside the same page changes (a tap on a chip,
          // a picked file); a new page starts at the top.
          const scrollers = [document.getElementById('auth-gate'), document.querySelector('#auth-gate .auth-scroll-inner'), document.querySelector('#auth-gate .auth-form-side'), document.scrollingElement];
          const samePage = authLastRenderedPageId === page.id;
          const savedTops = scrollers.map(el => el ? el.scrollTop : 0);
          if (container && samePage) { container.style.minHeight = container.offsetHeight + 'px'; }
          authLastRenderedPageId = page.id;
          if (container) {
            const body = page.stages.map(st => {
              let html = authPosterAppStageHTML(st);
              if (multi) {
                html = html.replace(/onkeydown="if\(event\.key==='Enter'\)\{event\.preventDefault\(\);authPosterAppNext\(\);\}"/g, '')
                  .replace(/<a href="#" onclick="authPosterAppNext\(\); return false;"[^>]*>Skip for now<\/a>/g, '');
              }
              // The in-app form shows a small helper line under each paid question; mirror it here.
              const hint = (authIsPaidStage(st) && st !== 'paidchoice' && typeof posterAppStageHint === 'function') ? posterAppStageHint(st) : '';
              const lab = multi && LABELS[st] ? `<label class="pa-lab">${LABELS[st]}</label>` : '';
              return `<div class="${multi ? 'pa-field' : ''}">${lab}${html}${hint ? `<div class="text-[11px] text-gray-400" style="margin-top:${multi ? 6 : 17}px;">${hint}</div>` : ''}</div>`;
            }).join('');
            container.innerHTML = (page.id === 'review' ? authPosterAppSummaryHTML() : '') + body;
            container.classList.add('pa-flow');
            const restore = () => scrollers.forEach((el, i) => { if (el) el.scrollTop = samePage ? savedTops[i] : 0; });
            restore();
            requestAnimationFrame(() => { restore(); container.style.minHeight = ''; });
          }
          const errEl = document.getElementById('auth-poster-app-error');
          if (errEl) { errEl.classList.remove('show'); errEl.textContent = "Couldn't save that. Please check your connection and try again."; }
          const title = document.getElementById('authHeadTitle');
          if (title) title.textContent = page.title || authPosterAppStageTitle(stage);
          const sub = document.getElementById('authHeadSub');
          if (sub) sub.textContent = page.sub || authPosterAppStageSub(stage);
          const eyebrow = document.getElementById('authEyebrow');
          if (eyebrow) eyebrow.textContent = `STEP ${authPosterAppStageIdx + 2} OF ${pages.length + 1}${page.kicker ? ' · ' + page.kicker.toUpperCase() : ''}`;
          setAuthSegments(authPosterAppStageIdx + 2, pages.length + 1);
          // Back navigation through the poster-app sub-stages goes through the single fixed top-left
          // arrow (#authBackBtn)
          const authGateEl = document.getElementById('auth-gate');
          if (authGateEl) authGateEl.classList.toggle('auth-photo-stage', stage === 'photo');
          const continueBtn = document.getElementById('auth-poster-app-continue-btn');
          if (continueBtn) {
            continueBtn.style.display = stage === 'photo' ? 'none' : 'block';
            continueBtn.textContent = (authPosterAppStageIdx >= pages.length - 1) ? 'Finish' : 'Continue';
          }
          // "Skip for now" on the photo step lives in the footer at the bottom of the screen
          const skipPhotoBtn = document.getElementById('auth-photo-skip-btn');
          if (skipPhotoBtn) skipPhotoBtn.style.display = stage === 'photo' ? 'block' : 'none';
        }
        function authSetPosterAppIntent(intent){
          posterAppDraft.intent = intent;
          // Changing intent changes which stage list applies
          authPosterAppStageIdx = 0;
          authRenderPosterAppStage();
        }
        function authSetPosterAppRole(role){
          posterAppDraft.role = role;
          authRenderPosterAppStage();
        }
        function authSetPosterAppCategory(category){
          posterAppDraft.businessCategory = category;
          authRenderPosterAppStage();
        }
        function authHandleBizDocSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (typeof validateOrRejectFile === 'function' && !validateOrRejectFile(input, file, 'bizDoc')) return;
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.businessDocumentPreviewUrl);
          posterAppDraft.businessDocumentFile = file;
          posterAppDraft.businessDocumentName = 'Paperwork';
          posterAppDraft.businessDocumentPreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          authRenderPosterAppStage();
        }
        function authRemoveBizDoc(){
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.businessDocumentPreviewUrl);
          posterAppDraft.businessDocumentFile = null;
          posterAppDraft.businessDocumentName = '';
          posterAppDraft.businessDocumentPreviewUrl = '';
          authRenderPosterAppStage();
        }
        // Front/back/proof-of-residence handlers for onboarding
        function authHandleIdFrontSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.idDocumentFrontPreviewUrl);
          posterAppDraft.idDocumentFile = file;
          posterAppDraft.idDocumentName = file.name || 'Document selected';
          posterAppDraft.idDocumentFrontPreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          posterAppDraft.idDocumentVerifiedFile = null;
          authRenderPosterAppStage();
        }
        function authRemoveIdFront(){
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.idDocumentFrontPreviewUrl);
          posterAppDraft.idDocumentFile = null;
          posterAppDraft.idDocumentName = '';
          posterAppDraft.idDocumentFrontPreviewUrl = '';
          posterAppDraft.idDocumentVerifiedFile = null;
          authRenderPosterAppStage();
        }
        function authHandleIdBackSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.idDocumentBackPreviewUrl);
          posterAppDraft.idDocumentBackFile = file;
          posterAppDraft.idDocumentBackName = file.name || 'Document selected';
          posterAppDraft.idDocumentBackPreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          authRenderPosterAppStage();
        }
        function authRemoveIdBack(){
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.idDocumentBackPreviewUrl);
          posterAppDraft.idDocumentBackFile = null;
          posterAppDraft.idDocumentBackName = '';
          posterAppDraft.idDocumentBackPreviewUrl = '';
          authRenderPosterAppStage();
        }
        function authHandleProofOfResidenceSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.proofOfResidencePreviewUrl);
          posterAppDraft.proofOfResidenceFile = file;
          posterAppDraft.proofOfResidenceName = file.name || 'Document selected';
          posterAppDraft.proofOfResidencePreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          authRenderPosterAppStage();
        }
        function authRemoveProofOfResidence(){
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.proofOfResidencePreviewUrl);
          posterAppDraft.proofOfResidenceFile = null;
          posterAppDraft.proofOfResidenceName = '';
          posterAppDraft.proofOfResidencePreviewUrl = '';
          authRenderPosterAppStage();
        }
        // Live selfie for the automated liveness + face-match check
        function authHandleSelfieSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.selfiePreviewUrl);
          posterAppDraft.selfieFile = file;
          posterAppDraft.selfieName = file.name || 'Selfie captured';
          posterAppDraft.selfiePreviewUrl = /^image\//.test(file.type || '') ? URL.createObjectURL(file) : '';
          authRenderPosterAppStage();
        }
        function authRemoveSelfie(){
          if (typeof posterAppRevokePreviewUrl === 'function') posterAppRevokePreviewUrl(posterAppDraft.selfiePreviewUrl);
          posterAppDraft.selfieFile = null;
          posterAppDraft.selfieName = '';
          posterAppDraft.selfiePreviewUrl = '';
          authRenderPosterAppStage();
        }
        // Quick client-side square center-crop (no interactive cropper during onboarding
        function authHandlePhotoSelected(input){
          const file = input.files && input.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function(ev){
            const img = new Image();
            img.onload = function(){
              const side = Math.min(img.width, img.height);
              const sx = (img.width - side) / 2;
              const sy = (img.height - side) / 2;
              const canvas = document.createElement('canvas');
              canvas.width = 640; canvas.height = 640;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, sx, sy, side, side, 0, 0, 640, 640);
              canvas.toBlob(blob => {
                if (!blob) return;
                // Only reached by the explore/network path now
                authPendingPhotoBlob = blob;
                const previewImg = document.getElementById('auth-photo-preview-img');
                const placeholder = document.getElementById('auth-photo-placeholder-icon');
                if (previewImg) { previewImg.src = canvas.toDataURL('image/jpeg', 0.9); previewImg.style.display = 'block'; }
                if (placeholder) placeholder.style.display = 'none';
                const errNow = document.getElementById('auth-poster-app-error');
                if (errNow) errNow.classList.remove('show');
                const addBtn = document.getElementById('auth-photo-add-btn');
                if (addBtn) addBtn.textContent = 'Change photo';
                // A photo is now staged
                const continueBtn = document.getElementById('auth-poster-app-continue-btn');
                if (continueBtn) continueBtn.style.display = 'block';
                const skipPhotoBtn = document.getElementById('auth-photo-skip-btn');
                if (skipPhotoBtn) skipPhotoBtn.style.display = 'none';
              }, 'image/jpeg', 0.9);
            };
            img.onerror = function(){
              const err = document.getElementById('auth-poster-app-error');
              if (err) { err.textContent = "That photo couldn't be read. Please try a JPG or PNG."; err.classList.add('show'); }
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(file);
          try { input.value = ''; } catch (e) {}
        }
        function authPosterAppBack(){
          if (authPosterAppStageIdx > 0) {
            authPosterAppStageIdx--;
            authRenderPosterAppStage();
          }
        }
        // "Skip for now" on the photo step: turns solid blue with a spinner so people can see it's working
        async function authSkipPhoto(){
          const btn = document.getElementById('auth-photo-skip-btn');
          if (btn && btn.classList.contains('loading')) return;
          if (btn) { btn.classList.add('loading'); btn.textContent = 'Skipping…'; }
          try { await authPosterAppNext(); }
          finally {
            if (btn) { btn.classList.remove('loading'); btn.textContent = 'Skip for now'; }
          }
        }
        async function authPosterAppNext(){
          const stages = authPosterAppPages();
          for (const cur of authCurrentPage().stages) {
          if (cur === 'intent' && authIntentPicks.size === 0) {
            const errEl = document.getElementById('auth-poster-app-error');
            if (errEl) { errEl.textContent = 'Pick at least one to continue.'; errEl.classList.add('show'); }
            return;
          }
          // A half-typed or impossible "date established" (e.g. 31/02/2020) shouldn't slide through
          if (cur === 'bizestablished' && typeof posterAppEstablishedError === 'function') {
            const dateErr = posterAppEstablishedError();
            if (dateErr) {
              const errEl = document.getElementById('auth-poster-app-error');
              if (errEl) { errEl.textContent = dateErr; errEl.classList.add('show'); }
              return;
            }
          }
          // Same rule as the in-app "Apply to post" form (posterAppStageError in jobs.js): can't
          // move past the consent checkbox unticked
          if (cur === 'bizdesc' && typeof posterAppBizdescError === 'function') {
            const descErr = posterAppBizdescError();
            if (descErr) {
              const errEl = document.getElementById('auth-poster-app-error');
              if (errEl) { errEl.textContent = descErr; errEl.classList.add('show'); }
              return;
            }
          }
          // Paid-courses pages: same rules as the in-app form (posterAppStageError in jobs.js).
          if (authIsPaidStage(cur) && typeof posterAppStageError === 'function') {
            const paidErr = posterAppStageError(cur);
            if (paidErr) {
              const errEl = document.getElementById('auth-poster-app-error');
              if (errEl) { errEl.textContent = paidErr; errEl.classList.add('show'); }
              return;
            }
          }
          if (cur === 'consent' && !posterAppDraft.consent) {
            const errEl = document.getElementById('auth-poster-app-error');
            if (errEl) { errEl.textContent = 'Please agree to the Terms of Service and Privacy Policy to continue.'; errEl.classList.add('show'); }
            return;
          }
          // Same rule as the in-app "Apply to post" form (posterAppStageError in jobs.js): proof the
          // business is real is required, not optional
          if (cur === 'bizdoc' && !posterAppDraft.businessDocumentFile) {
            const errEl = document.getElementById('auth-poster-app-error');
            if (errEl) { errEl.textContent = 'Please upload something that proves your business is real to continue.'; errEl.classList.add('show'); }
            return;
          }
          if (cur === 'iddoc' && !posterAppDraft.idDocumentFile) {
            const errEl = document.getElementById('auth-poster-app-error');
            if (errEl) { errEl.textContent = 'Please submit an ID to continue.'; errEl.classList.add('show'); }
            return;
          }
          if (cur === 'iddoc' && !(posterAppDraft.idCountry || '').trim()) {
            const errEl = document.getElementById('auth-poster-app-error');
            if (errEl) { errEl.textContent = 'Please tell us which country issued your ID.'; errEl.classList.add('show'); }
            return;
          }
          // Same AI-backed check as the in-app "Apply to post" form (posterAppVerifyIdDocument in
          // jobs.js)
          if (cur === 'iddoc' && typeof posterAppVerifyIdDocument === 'function') {
            const continueBtn = document.getElementById('auth-poster-app-continue-btn');
            const originalLabel = continueBtn ? continueBtn.textContent : '';
            if (continueBtn) { continueBtn.disabled = true; continueBtn.textContent = 'Checking ID…'; }
            const ok = await posterAppVerifyIdDocument('auth-poster-app-error');
            if (continueBtn) { continueBtn.disabled = false; continueBtn.textContent = originalLabel; }
            if (!ok) return;
          }
          // Same rule as the in-app "Apply to post" form (posterAppStageError in jobs.js): a live
          // selfie is required for the automated liveness + face-match check
          }
          if (authPosterAppStageIdx < stages.length - 1) {
            authPosterAppStageIdx++;
            authRenderPosterAppStage();
            return;
          }
          await authSubmitPosterApp();
        }
        // The ONLY place a new account's profile is written (name, username, onboarded flag)
        async function authCommitNewAccount(){
          if (typeof saveUserStateNow === 'function') { try { await saveUserStateNow(); } catch (e) {} }
          if (typeof syncPublicProfile === 'function') { try { await syncPublicProfile(); } catch (e) {} }
          authProfileJustCompleted = true;
          try { await authMarkOnboarded(); } finally { authProfileJustCompleted = false; }
          const committedOk = (await authCheckNeedsProfileSetup()) === false;
          if (committedOk) authClearOnboardingPending();
          // The photo picked on "Your profile" is saved once the account exists
          const photo = committedOk ? authPendingPhotoBlob : null;
          if (photo && typeof uploadProfilePhotoToStorage === 'function') {
            authPendingPhotoBlob = null;
            const job = (async () => {
              try {
                const url = await uploadProfilePhotoToStorage(photo) || await uploadProfilePhotoToStorage(photo); if (!url) return;
                profileData.photo = url; profileData.photoCleared = false;
                if (typeof saveUserStateNow === 'function') { try { await saveUserStateNow(); } catch (e) {} }
                if (typeof syncPublicProfile === 'function') { try { await syncPublicProfile(); } catch (e) {} }
                if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
              } catch (e) {}
            })();
            await Promise.race([job, new Promise(r => setTimeout(r, 12000))]);   // a slow network must not hold the door
          }
          return committedOk;
        }
        // Backing out of onboarding before the end: the half-made sign-in must not turn into an
        // account
        async function authAwaitPendingDiscard(){
          try { if (window.__authDiscardPromise) await window.__authDiscardPromise; } catch (e) {}
        }
        async function authDiscardUnfinishedAccount(){
          try {
            if ((await authCheckNeedsProfileSetup()) === true && typeof deleteAccountRemote === 'function') {
              await deleteAccountRemote();
            }
          } catch (e) {}
          try { const sb = getSupabaseClient(); if (sb) await sb.auth.signOut().catch(() => {}); } catch (e) {}
          try { resetCachedAuthUser(); } catch (e) {}
          authClearOnboardingPending();
          if (typeof profileData !== 'undefined') { profileData.name = ''; profileData.username = ''; }
        }
        let authSubmittingPosterApp = false;
        async function authSubmitPosterApp(){
          if (authSubmittingPosterApp) return;
          // Belt-and-suspenders alongside the stage-level UI
          if (posterAppDraft.intent === 'post' && (!posterAppDraft.businessDocumentFile || !posterAppDraft.idDocumentFile || !(posterAppDraft.idCountry || '').trim() || !posterAppDraft.consent)) {
            const err = document.getElementById('auth-poster-app-error');
            if (err) {
              err.textContent = !posterAppDraft.businessDocumentFile ? 'Please upload something that proves your business is real.' : !posterAppDraft.idDocumentFile ? 'Please submit an ID to continue.' : !(posterAppDraft.idCountry || '').trim() ? 'Please tell us which country issued your ID.' : 'Please agree to the Terms of Service and Privacy Policy to continue.';
              err.classList.add('show');
            }
            return;
          }
          if (posterAppDraft.intent === 'post' && posterAppDraft.sellPaid && typeof paidSellerMissingFieldMessage === 'function') {
            const paidMissing = paidSellerMissingFieldMessage();
            if (paidMissing) {
              const err = document.getElementById('auth-poster-app-error');
              if (err) { err.textContent = paidMissing; err.classList.add('show'); }
              return;
            }
          }
          authSubmittingPosterApp = true;
          const btn = document.getElementById('auth-poster-app-continue-btn');
          if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; btn.textContent = 'Sending…'; }
          // Only now -- at the very last button -- does the account actually get created.
          const committed = await authCommitNewAccount();
          if (!committed) {
            authSubmittingPosterApp = false;
            const err = document.getElementById('auth-poster-app-error');
            if (err) { err.textContent = "We couldn't finish setting up your account. Check your connection and try again."; err.classList.add('show'); }
            if (btn) { btn.disabled = false; btn.style.opacity = ''; btn.textContent = 'Continue'; }
            return;
          }
          // Explore/network picked a profile photo instead of the business questions
          if (authPendingPhotoBlob) {
            try {
              let remoteUrl = await uploadProfilePhotoToStorage(authPendingPhotoBlob);
              if (!remoteUrl) remoteUrl = await uploadProfilePhotoToStorage(authPendingPhotoBlob);
              if (remoteUrl && typeof profileData !== 'undefined') {
                profileData.photo = remoteUrl;
                profileData.photoCleared = false;
                if (typeof saveUserStateNow === 'function') { try { await saveUserStateNow(); } catch (e) {} }
                if (typeof syncPublicProfile === 'function') { try { await syncPublicProfile(); } catch (e) {} }
              }
            } catch (e) { /* onboarding shouldn't block account creation over a photo upload hiccup */ }
          }
          let ok = typeof submitPosterApplication === 'function' ? await submitPosterApplication() : true;
          // Explore/network people aren't applying for anything
          if (!ok && posterAppDraft.intent !== 'post') ok = true;
          authSubmittingPosterApp = false;
          if (!ok) {
            const err = document.getElementById('auth-poster-app-error');
            if (err) err.classList.add('show');
            if (btn) { btn.disabled = false; btn.style.opacity = ''; btn.textContent = 'Continue'; }
            return;
          }
          // No full-screen "Creating your account" cover
          await authEnterApp();
          hideAuthTransitionLoading(true);
        }
        // One dispatcher for the fixed top-left arrow (#authBackBtn). It EXITS onboarding from any page.
        // The "Back" pill at the bottom (authFlowBack) is what goes one page back.
        // Phone "Continue with email": the first page itself turns into an email box + Continue pill (no extra page)
        function authOpenEmailInline(prefill){
          if (window.__stitchInApp) return;
          const gate = document.getElementById('auth-gate'); if (!gate) return;
          gate.classList.add('auth-email-mode');
          const back = document.getElementById('authBackBtn'); if (back) back.style.display = 'flex';
          const inp = document.getElementById('auth-m-entry-email');
          const li = document.getElementById('auth-li-email');
          if (inp) inp.value = prefill || inp.value || (li && li.value) || '';
          const err = document.getElementById('auth-m-entry-error'); if (err) err.classList.remove('show');
          setTimeout(() => { if (inp) inp.focus(); }, 60);
        }
        // Phone first page: the email box is always there. Tapping it (keyboard opens) hides Google and OR and
        // lifts the box up; putting the keyboard away brings them back. The arrow sends the code.
        function authQuickFocus(){
          if (window.__stitchInApp) return;
          const gate = document.getElementById('auth-gate'); if (!gate) return;
          gate.classList.add('auth-email-mode');
          const err = document.getElementById('auth-m-entry-error'); if (err) err.classList.remove('show');
        }
        function authQuickBlur(){
          const hold = window.__authQuickGo;
          setTimeout(function(){
            window.__authQuickGo = false;
            if (hold) return;
            const inp = document.getElementById('auth-m-entry-email');
            if (inp && document.activeElement === inp) return;
            const gate = document.getElementById('auth-gate'); if (!gate) return;
            gate.classList.remove('auth-email-mode');
          }, 120);
        }
        function authEntryContinue(){
          window.__authQuickGo = true;
          const inp = document.getElementById('auth-m-entry-email');
          const err = document.getElementById('auth-m-entry-error');
          const email = inp ? inp.value.trim() : '';
          const fail = (m) => { if (err) { err.textContent = m; err.classList.add('show'); } if (inp) inp.focus(); };
          if (!email) { fail('Enter your email to continue.'); return; }
          if (!isValidEmail(email)) { fail('Enter a valid email address (e.g. name@example.com).'); return; }
          if (!getSupabaseClient()) { fail('Sign-in backend is not configured yet.'); return; }
          if (err) err.classList.remove('show');
          if (inp) inp.blur();
          const li = document.getElementById('auth-li-email'); if (li) li.value = email;
          authShowVerify(email);
        }
        function authGoBack(){
          const wasCode = authIsVerifyScreenActive();
          authForgetPendingVerify();
          const posterPanel = document.getElementById('auth-panel-poster-app');
          const profilePanel = document.getElementById('auth-panel-complete-profile');
          const inOnboarding = !!((posterPanel && posterPanel.classList.contains('active')) || (profilePanel && profilePanel.classList.contains('active')));
          if (inOnboarding) { authExitOnboarding(); return; }
          authShowLogin();
          // phone: back from the code page returns to the email box (email kept); back from the email box goes to the first buttons
          if (wasCode && window.matchMedia('(max-width:699px)').matches && (typeof authPendingEmail !== 'undefined' && authPendingEmail)) authOpenEmailInline(authPendingEmail);
        }
        // ---- An unfinished sign-up must never turn into an account ----
        // While onboarding is on screen the account is only "pending". If the page closes before the
        // last pill, the half-made account is deleted.
        function authOnboardingActive(){
          const a = document.getElementById('auth-panel-complete-profile');
          const b = document.getElementById('auth-panel-poster-app');
          return !!((a && a.classList.contains('active')) || (b && b.classList.contains('active')));
        }
        function authMarkOnboardingPending(){
          try {
            getCachedAuthUser().then(function(u){
              if (u && u.id) { try { localStorage.setItem('stitchOnboardingPending', u.id); } catch (e) {} }
            }).catch(function(){});
            getAuthAccessToken().then(function(t){ window.__authOnboardToken = t || null; }).catch(function(){});
          } catch (e) {}
        }
        function authClearOnboardingPending(){
          try { localStorage.removeItem('stitchOnboardingPending'); } catch (e) {}
          window.__authOnboardToken = null;
        }
        window.addEventListener('pagehide', function(ev){
          try {
            if (ev && ev.persisted) return;
            if (authSubmittingPosterApp || authCompletingProfile || !authOnboardingActive()) return;
            const t = window.__authOnboardToken;
            if (!t) return;
            fetch('https://' + SUPABASE_PROJECT_REF + '.supabase.co/functions/v1/delete-account', {
              method: 'POST', keepalive: true,
              headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t, 'apikey': SUPABASE_ANON_KEY },
            });
            try { localStorage.removeItem('stitchOnboardingPending'); } catch (e) {}
          } catch (e) {}
        });
        // At the next open: an account that was left mid-onboarding is removed, and the person lands
        // on the login screen
        async function authDiscardStalePendingOnboarding(){
          let pend = null;
          try { pend = localStorage.getItem('stitchOnboardingPending'); } catch (e) {}
          if (!pend) return;
          try {
            const sb = getSupabaseClient();
            if (!sb) return;
            const { data } = await sb.auth.getSession();
            const user = data && data.session && data.session.user;
            if (user && user.id === pend) {
              await authDiscardUnfinishedAccount();
              authClearOnboardingPending();
              location.replace(location.pathname);
              return;
            }
          } catch (e) {}
          authClearOnboardingPending();
        }
        // Leaving onboarding abandons sign-up: no account is kept
        function authExitOnboarding(){
          authForgetPendingVerify();
          authShowLogin();
          window.__authDiscardPromise = authDiscardUnfinishedAccount().catch(() => {}).finally(() => { window.__authDiscardPromise = null; });
        }
        // The floating "Back" pill: one page back at a time. From the very first onboarding page
        // there is no earlier page, so it leaves the process the same way the top arrow does.
        function authFlowBack(){
          if (authSubmittingPosterApp || authCompletingProfile) return;
          authExitOnboarding();
        }
        async function applyGoogleProfileInfo(){
          // Disabled on purpose: the name and profile photo shown in the app must only ever come
          // from what the person explicitly sets in Edit Profile
          return;
        }

        const BOOT_TIMED_OUT = Symbol('boot-timed-out');
        function withBootBudget(promise, ms){
          return Promise.race([
            promise,
            new Promise(resolve => setTimeout(() => resolve(BOOT_TIMED_OUT), ms)),
          ]);
        }

        async function authEnterApp(){
          try { localStorage.setItem('ask-logoligi', '1'); } catch (e) {}   // Messaging says "Ask Logoligi" once after each sign-in
          authClearOnboardingPending();
          authForgetPendingVerify();
          // The account's saved theme (appPrefs) only arrives after the data loads below, which is
          // after the loading skeleton is already on screen
          try {
            if ((typeof stitchResolveTheme === 'function' ? stitchResolveTheme() === 'dark' : localStorage.getItem('stitchTheme') === 'dark')) {
              document.body.classList.add('dark-mode');
              document.documentElement.classList.add('dark-mode');
              if (typeof applyThemeColorMeta === 'function') applyThemeColorMeta();
            }
          } catch (e) {}
          // Put the Home skeleton cover up FIRST, then drop the Get Started gate underneath it with no
          // fade, so the gate can never be seen dissolving or re-appearing between login and the feed
          window.__stitchInApp = true;
          authSigningMark(false);
          try { if (typeof showAuthTransitionLoading === 'function') showAuthTransitionLoading('', '', true); } catch (e) {}
          const gate = document.getElementById('auth-gate');
          if (gate) { gate.classList.add('auth-hidden'); gate.classList.add('auth-gone'); }
          resetCachedAuthUser();
          // Belt-and-suspenders alongside the same call in authSignOut(): make sure no stale cached
          // feed/profile DOM from a previous session can survive into this login either
          if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
          // Every fresh login should show the Home feed's loading state again (the shimmer skeleton,
          // or a cached snapshot if one's saved) while this session's own data comes in
          if (typeof remotePostsLoaded !== 'undefined') remotePostsLoaded = false;
          // Re-arm the initial-media hold (see preloadInitialFeedMedia in feed.js) for this fresh
          // session
          if (typeof feedInitialMediaPreloadDone !== 'undefined') feedInitialMediaPreloadDone = (window.__stitchFreshSignup === true);

          // Paint this account's last-known-good name/username/photo (see hydrateProfileFromCache in
          // profile.js) BEFORE the very first feed paint below, not after
          try {
            const sbBoot = getSupabaseClient();
            if (sbBoot) {
              const { data: bootSessionData } = await sbBoot.auth.getSession();
              const bootUserId = bootSessionData && bootSessionData.session && bootSessionData.session.user ? bootSessionData.session.user.id : null;
              if (bootUserId && typeof hydrateProfileFromCache === 'function') {
                hydrateProfileFromCache(bootUserId);
                if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
              }
            }
          } catch (e) { /* profile-cache warm-up is a nicety, never worth blocking login over */ }

          // Build the real app shell right now instead of waiting on the data loads below
          await renderApp();
          const appShellEl = document.getElementById('app-shell');
          if (appShellEl) appShellEl.classList.add('boot-locked');

          // Always land on Home after logging in
          if (typeof currentTab !== 'undefined' && currentTab !== 0 && typeof switchTab === 'function') switchTab(0);
          // Covers the gap the two lines above don't: a returning login (appShellMounted already
          // true, so renderApp() no-op'd) where the person happened to already be sitting on tab 0
          if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof renderFeed === 'function') renderFeed();
          // The app shell (nav/top bar) and the Home feed's shimmer skeleton are now on screen
          if (typeof hideAuthTransitionLoading === 'function') hideAuthTransitionLoading(true);
          // Fresh login/signup: the next time Classroom is opened this session, show the spin-up
          // animation once again
          if (typeof classroomNeedsLoadingAnimation !== 'undefined') classroomNeedsLoadingAnimation = true;

          if (typeof rollAIRobotPoseForNewLogin === 'function') rollAIRobotPoseForNewLogin();

          if (typeof preloadAppImageAssets === 'function') preloadAppImageAssets();

          // Fire-and-forget admin notice check.
          if (typeof checkAppNotice === 'function') checkAppNotice();
          if (typeof startAppNoticeLive === 'function') startAppNoticeLive();

          // Feed load chain split out of the big Promise.all so the feed paints as soon as its own
          // data is ready. Listings start fetching right away, in parallel.
          if (typeof loadOpportunitiesRemote === 'function') loadOpportunitiesRemote();
          if (typeof subscribeToOpportunitiesRealtime === 'function') subscribeToOpportunitiesRealtime();

          const remotePostsPrefetch = (typeof fetchRemotePostsRaw === 'function') ? fetchRemotePostsRaw() : null;
          const feedReadyLoads = ensureUserStateLoaded(true).then(() => Promise.all([
            loadCareerStartProfile(),
            loadRemotePosts(remotePostsPrefetch).then(() => loadPostInteractions()),
          ]));
          // Other people's glimpses (stories), fetched in parallel with posts
          const glimpsesReadyLoads = loadRemoteGlimpses().catch(() => false);
          // Fires once both the feed's own chain AND glimpses have resolved
          Promise.all([feedReadyLoads, glimpsesReadyLoads]).then(async () => {
            if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof renderFeed === 'function') {
              // Hold the skeleton open a beat longer until the first screenful of media has actually
              // loaded
              if (window.__stitchFreshSignup !== true && typeof preloadInitialFeedMedia === 'function') await preloadInitialFeedMedia();
              renderFeed();
            }
          }).catch(() => {});

          const essentialLoads = getCachedAuthUser().then(() => Promise.all([
            loadCurrentUserRole().then(() => (typeof loadCreatorState === 'function' ? loadCreatorState() : null)),
            subscribeToUserNotifications(),
            loadUnreadNotificationsRemote(),
            feedReadyLoads,
            loadCoursesRemote(),
            loadOpportunitiesRemote(),
            glimpsesReadyLoads,
            subscribeToIncomingMessages(),
            subscribeToPresence(),
            startLastActiveHeartbeat(),
            subscribeToIncomingCalls(),
            subscribeToIncomingLectureCalls(),
            subscribeToConnectionUpdates(),
            (typeof startConnectionsPolling === 'function' ? startConnectionsPolling() : null),
            subscribeToCoursesRealtime(),
            startCoursesPolling(),
            startOpportunitiesPolling(),
            subscribeToCollabMembership(),
            subscribeToFeedActivity(),
            (typeof startFeedPolling === 'function' ? startFeedPolling() : null),
            // Kick off the Discover people list right away instead of waiting for the person to open
            // Discover/the profile panel
            (typeof loadDiscoverPeople === 'function' ? loadDiscoverPeople() : Promise.resolve()),
            (typeof subscribeToDiscoverPeople === 'function' ? subscribeToDiscoverPeople() : null),
            (typeof startDiscoverPeoplePolling === 'function' ? startDiscoverPeoplePolling() : null),
          ])).catch(e => console.error(e));

          const result = await withBootBudget(essentialLoads, 2000);
          initPushNotifications();
          startMessagePolling();

          essentialLoads.then(async () => {
            // Not re-rendering Home here on purpose. feedReadyLoads already repaints it with real data.
            if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
          });

          if (typeof checkPendingChallengeLinkJoin === 'function') checkPendingChallengeLinkJoin();
          if (typeof checkPendingCollabLinkJoin === 'function') checkPendingCollabLinkJoin();
          if (typeof checkPendingMeetingLink === 'function') checkPendingMeetingLink();
          // Links that arrived before sign-in (the page reloaded and dropped the address-bar params)
          try {
            const raw = localStorage.getItem('stitch-pending-link');
            localStorage.removeItem('stitch-pending-link');
            const sv = raw ? JSON.parse(raw) : null;
            if (sv && sv.p && Date.now() - sv.t < 24 * 3600 * 1000) {
              const p = sv.p;
              if (p.post && !(window.__linkDone && window.__linkDone.post) && typeof openPostById === 'function') {
                (window.__linkDone = window.__linkDone || {}).post = true;
                openPostById(isNaN(Number(p.post)) ? p.post : Number(p.post));
              } else if (p.joinCollab && !window.location.search) history.replaceState(null, '', window.location.pathname + '?joinCollab=' + encodeURIComponent(p.joinCollab) + (p.k ? '&k=' + encodeURIComponent(p.k) : ''));
              else if (p.joinLecture && !window.location.search) history.replaceState(null, '', window.location.pathname + '?joinLecture=' + encodeURIComponent(p.joinLecture));
              else if (p.glimpse && !window.location.search) history.replaceState(null, '', window.location.pathname + '?glimpse=' + encodeURIComponent(p.glimpse));
              else if (p.u && !window.location.search) history.replaceState(null, '', window.location.pathname + '?u=' + encodeURIComponent(p.u));
              else if (p.joinClass && !window.location.search) history.replaceState(null, '', window.location.pathname + '?joinClass=' + encodeURIComponent(p.joinClass));
              else if (p.course && !window.location.search) history.replaceState(null, '', window.location.pathname + '?course=' + encodeURIComponent(p.course));
              else if (p.joinChallenge && !window.location.search) history.replaceState(null, '', window.location.pathname + '?joinChallenge=' + encodeURIComponent(p.joinChallenge));
              if (p.joinChallenge && typeof checkPendingChallengeLinkJoin === 'function') checkPendingChallengeLinkJoin();
              if (p.joinCollab && typeof checkPendingCollabLinkJoin === 'function') checkPendingCollabLinkJoin();
            }
          } catch (e) { /* best effort */ }
          if (typeof checkPendingLectureLinkJoin === 'function') checkPendingLectureLinkJoin();
          if (typeof checkPendingGlimpseLink === 'function') checkPendingGlimpseLink();
          if (typeof checkPendingClassLink === 'function') checkPendingClassLink();
          if (typeof checkPendingCourseLink === 'function') checkPendingCourseLink();
          if (typeof checkPendingOppLink === 'function') checkPendingOppLink();
          if (typeof checkPendingProfileLink === 'function') checkPendingProfileLink();

          // The tab bar stays locked until the Home skeleton has fully finished loading and the real
          // feed is on screen
          if (result === BOOT_TIMED_OUT) {
            withBootBudget(essentialLoads, 15000).then(async () => {
              if (typeof currentTab !== 'undefined' && currentTab === 0 && typeof renderFeed === 'function') {
                if (typeof preloadInitialFeedMedia === 'function') await preloadInitialFeedMedia();
                renderFeed();
              }
              if (typeof currentTab !== 'undefined' && currentTab === 4 && typeof patchProfileHeaderInPlace === 'function') patchProfileHeaderInPlace();
              if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
            });
          }
          // Last-resort safety net so a fully stalled connection can never trap someone on the
          // skeleton forever (the media preload's own hard timeout is 60s)
          setTimeout(() => { if (typeof unlockBootShell === 'function') unlockBootShell(); }, 70000);

          setTimeout(() => { if (!window.__msgBadgeSynced) { window.__msgBadgeSynced = true; try { refreshMessagingBadges(); } catch (e) {} } }, 20000);
          essentialLoads
            .then(() => applyGoogleProfileInfo())
            .then(() => {
              if (typeof updateNavProfileIcon === 'function') updateNavProfileIcon();
            })
            .then(() => Promise.all([
              syncPublicProfile(),
              loadIncomingConnectionRequests(),
              loadMyAcceptedIncomingRequests(),
              loadMyAcceptedOutgoingRequests(),
              refreshNetworkCount(),
              loadMyCollaborations(),
              reconcileUnreadMessages(),
              (typeof reconcileConvoOrder === 'function' ? reconcileConvoOrder() : Promise.resolve()),
            ]))
            .catch(() => {})
            .then(() => {
              window.__msgBadgeSynced = true;
              // Connections are loaded now: show any feed posts that were held back until then
              if (typeof feedRefreshForNetworkChange === 'function') feedRefreshForNetworkChange();
              refreshMessagingBadges();
              if (typeof refreshNotifBadge === 'function') refreshNotifBadge();
              if (typeof prefetchContactProfiles === 'function') prefetchContactProfiles().catch(e => console.error(e));
              if (typeof preloadChatMedia === 'function') setTimeout(() => { preloadChatMedia().catch(() => {}); }, 1500);
            })
            .catch(e => console.error(e));
        }

        // ---- One tap, one code ----
        // Every tap that asks for a code makes the codes before it useless. Supabase drops the old code as soon as it
        // sends a new one, but it refuses to send twice within its waiting time, and then the old code would still
        // work. So the app keeps the rule itself: while the newest tap has no code of its own yet, nothing entered is
        // accepted, and the new code goes out by itself the moment Supabase allows it.
        const AUTH_OTP_DUE_KEY = 'stitch_otp_due';
        let authOtpTap = 0;                 // the newest tap
        let authOtpReady = true;            // false until the newest tap has its own code
        let authOtpSending = null;          // the send that is running now
        let authOtpDueAt = 0, authOtpDueTimer = null, authOtpSentOnce = false;
        function authOtpNote(text, color){
          const err = document.getElementById('auth-verify-error'); if (!err) return;
          err.textContent = text || ''; err.style.color = color || ''; err.classList.toggle('show', !!text);
        }
        function authOtpStopWait(){
          if (authOtpDueTimer) { clearInterval(authOtpDueTimer); authOtpDueTimer = null; }
          authOtpDueAt = 0; try { sessionStorage.removeItem(AUTH_OTP_DUE_KEY); } catch (e) {}
        }
        function authOtpWaitText(){
          const n = Math.max(1, Math.ceil((authOtpDueAt - Date.now()) / 1000));
          return 'The earlier code no longer works. Your new code goes out in ' + n + (n === 1 ? ' second.' : ' seconds.');
        }
        function authOtpWait(at){
          authOtpStopWait(); authStopResendCountdown();
          authOtpReady = false; authOtpDueAt = at;
          try { sessionStorage.setItem(AUTH_OTP_DUE_KEY, JSON.stringify({ email: authPendingEmail, at: at })); } catch (e) {}
          const btn = document.getElementById('auth-resend-btn'), cd = document.getElementById('auth-resend-countdown'), tap = authOtpTap;
          const tick = () => {
            if (tap !== authOtpTap || !authIsVerifyScreenActive()) { authOtpStopWait(); return; }   // they left, or tapped again: that tap asks for its own code
            if (Date.now() >= at) { authOtpStopWait(); authSendOtp(); return; }
            if (btn) btn.classList.add('hidden');
            if (cd) { cd.classList.remove('hidden'); cd.textContent = ' Resend in 0:' + String(Math.min(59, Math.ceil((at - Date.now()) / 1000))).padStart(2, '0'); }
            authOtpNote(authOtpWaitText(), '#b45309');
          };
          tick(); authOtpDueTimer = setInterval(tick, 1000);
        }
        // After a refresh the code page comes back by itself: keep waiting if the newest tap was still waiting
        function authOtpRestore(email){
          authOtpReady = true;
          try { const d = JSON.parse(sessionStorage.getItem(AUTH_OTP_DUE_KEY) || 'null'); if (d && d.email === email && d.at) authOtpWait(Math.min(d.at, Date.now() + 60000)); } catch (e) {}
        }
        async function authSendOtp(){
          const tap = ++authOtpTap;
          authOtpReady = false; authOtpStopWait();
          // A send from an earlier tap may still be running: let it finish, so that this one is always the last
          while (authOtpSending) { try { await authOtpSending; } catch (e) {} if (tap !== authOtpTap) return; }
          const run = authSendOtpNow(tap); authOtpSending = run;
          try { await run; } finally { if (authOtpSending === run) authOtpSending = null; }
        }
        async function authSendOtpNow(tap){
          await authAwaitPendingDiscard();
          if (tap !== authOtpTap) return;
          const sb = getSupabaseClient();
          if (!sb) { authOtpNote('Sign-in backend is not configured yet.'); return; }
          const again = authOtpSentOnce;
          try {
            // This single Get Started panel is now the only entry point, so shouldCreateUser is always
            // true
            const { error } = await sb.auth.signInWithOtp({
              email: authPendingEmail,
              options: { shouldCreateUser: true }
            });
            if (!error) authOtpSentOnce = true;
            if (tap !== authOtpTap) return;
            if (!error) {
              authOtpReady = true;
              if (again) { authOtpNote('New code sent. Use the one in the newest email.', '#15803d'); authStartResendCountdown(); }
              else authOtpNote('');
              return;
            }
            console.error('OTP send error:', error);
            const wait = /after (\d+) second/i.exec(error.message || '');
            if (wait) { authOtpWait(Date.now() + (Number(wait[1]) + 1) * 1000); return; }
            authStopResendCountdown();
            if (/rate limit|only request this after|security purposes/i.test(error.message || '') || error.status === 429) authOtpNote('Too many codes were asked for. Wait a few minutes, then tap Resend code.', '#b45309');
            else authOtpNote((error.message && error.message !== '{}') ? error.message : 'Could not send the code. Tap Resend code to try again.');
          } catch (e) {
            if (tap === authOtpTap) { authStopResendCountdown(); authOtpNote('Could not send the code. Check your connection, then tap Resend code.'); }
          }
        }
        // ---- OTP resend countdown + input handling ----
        function authResendCode(){
          authOtpSet('');
          document.getElementById('auth-verify-error').classList.remove('show');
          const first = document.getElementById('auth-otp');
          if (first) first.focus();
          authSendOtp();
          authStartResendCountdown();
        }
        let authResendTimer = null;
        let authResendSecondsLeft = 0;
        const AUTH_RESEND_WAIT_SECONDS = 60; 
        function authStartResendCountdown(){
          authStopResendCountdown();
          authResendSecondsLeft = AUTH_RESEND_WAIT_SECONDS;
          authRenderResendCountdown();
          authResendTimer = setInterval(() => {
            authResendSecondsLeft -= 1;
            if (authResendSecondsLeft <= 0) { authStopResendCountdown(); return; }
            authRenderResendCountdown();
          }, 1000);
        }
        function authStopResendCountdown(){
          if (authResendTimer) { clearInterval(authResendTimer); authResendTimer = null; }
          authResendSecondsLeft = 0;
          const btn = document.getElementById('auth-resend-btn');
          const countdown = document.getElementById('auth-resend-countdown');
          if (btn) btn.classList.remove('hidden');
          if (countdown) countdown.classList.add('hidden');
        }
        function authRenderResendCountdown(){
          const btn = document.getElementById('auth-resend-btn');
          const countdown = document.getElementById('auth-resend-countdown');
          if (btn) btn.classList.add('hidden');
          if (countdown) {
            countdown.classList.remove('hidden');
            countdown.textContent = ' Resend in 0:' + String(Math.min(59, authResendSecondsLeft)).padStart(2, '0');
          }
        }
        // All six digits are in: same as pressing Verify & Continue
        function authKeypadDone(){
          if (typeof authSubmittingVerify !== 'undefined' && authSubmittingVerify) return;
          const f = document.querySelector('#auth-panel-verify form');
          if (f && f.requestSubmit) f.requestSubmit(); else if (f) authSubmitVerify({ preventDefault(){} });
        }
        // Wrong code: the boxes shake, then clear so the next try can start right away
        function authOtpShake(){
          const row = document.querySelector('#auth-panel-verify .auth-otp-row');
          if (!row) return;
          row.classList.remove('auth-otp-shake'); void row.offsetWidth; row.classList.add('auth-otp-shake');
          try { if (navigator.vibrate) navigator.vibrate([40, 30, 40]); } catch (e) {}
          setTimeout(() => {
            row.classList.remove('auth-otp-shake');
            authOtpSet('');
            const first = document.getElementById('auth-otp'); if (first) first.focus();
          }, 520);
        }
        // One real box holds the whole code and lies over six drawn ones. Six separate boxes stop phones and browsers from
        // offering the code; a single "one-time-code" box is what they look for.
        function authOtpClean(v){ return String(v || '').replace(/[^0-9]/g, '').slice(0, 6); }
        function authOtpPaint(){
          const el = document.getElementById('auth-otp'); if (!el) return;
          const v = authOtpClean(el.value), at = document.activeElement === el ? Math.min(v.length, 5) : -1;
          for (let i = 0; i < 6; i++) { const b = document.getElementById('auth-otp-' + i); if (b) { b.textContent = v[i] || ''; b.classList.toggle('on', i === at); } }
        }
        function authOtpSet(v){ const el = document.getElementById('auth-otp'); if (el) el.value = authOtpClean(v); authOtpPaint(); }
        function authOtpFocus(){
          const el = document.getElementById('auth-otp'); if (!el) return;
          try { el.setSelectionRange(el.value.length, el.value.length); } catch (x) {}
          authOtpPaint();
        }

        // Fills the six boxes from a string of digits (autofill from the phone, or paste). A full 6-digit
        // code is submitted straight away.
        function authOtpFill(raw){
          const digits = String(raw || '').replace(/[^0-9]/g, '').slice(0, 6);
          if (!digits) return false;
          authOtpSet(digits);
          const target = document.getElementById('auth-otp');
          if (target) target.focus();
          const err = document.getElementById('auth-verify-error');
          if (err) err.classList.remove('show');
          if (digits.length === 6) setTimeout(authKeypadDone, 150);
          return true;
        }
        // "Paste code from clipboard": copy the code from the email, come back and tap this
        async function authPasteCode(){
          if (authSugCode) { const c = authSugCode; authSugShow(''); authOtpFill(c); return; }
          const btn = document.getElementById('auth-paste-btn');
          const lbl = btn && btn.querySelector('span');
          const say = (t) => { if (!lbl) return; const old = lbl.dataset.l || (lbl.dataset.l = lbl.textContent); lbl.textContent = t; setTimeout(() => { lbl.textContent = old; }, 2200); };
          try {
            const txt = await navigator.clipboard.readText();
            if (!authOtpFill(txt)) say('No 6-digit code copied yet');
          } catch (e) {
            say('Copy the code from your email first');
          }
        }
        // Code suggestion under the boxes, like a phone keyboard's suggestion bar: once the phone has allowed this app
        // to read what you copy, the code you copied from the email shows there ("482913") and one tap fills the boxes.
        // Until then it says "Paste code" (the first tap asks the phone once).
        let authSugCode = '';
        let authSugBack = false;   // came back from another app (the email) while the code page was open
        function authSugShow(code){
          authSugCode = code || '';
          const btn = document.getElementById('auth-paste-btn'); if (!btn) return;
          const lbl = btn.querySelector('span');
          btn.classList.toggle('has-code', !!authSugCode);
          const show = !!authSugCode || authSugBack;
          const bar = document.getElementById('auth-kp-sug'); if (bar) bar.classList.toggle('on', show);
          if (lbl) { delete lbl.dataset.l; lbl.innerHTML = authSugCode ? '<b>' + authSugCode + '</b>' : show ? 'Paste code' : ''; }
        }
        async function authSugRefresh(tries){
          const panel = document.getElementById('auth-panel-verify'), gate = document.getElementById('auth-gate');
          if (!panel || !panel.classList.contains('active') || (gate && gate.classList.contains('auth-verify-entry'))) return;
          try {
            if (!navigator.clipboard || !navigator.clipboard.readText) return;
            const st = navigator.permissions ? await navigator.permissions.query({ name: 'clipboard-read' }) : null;
            if (!st || st.state !== 'granted') { authSugShow(''); return; }
            const m = String(await navigator.clipboard.readText() || '').match(/\b\d{6}\b/);
            authSugShow(m ? m[0] : '');
          } catch (e) {
            // Right after coming back the phone may not allow reading yet: try again a moment later
            if ((tries || 0) < 3) setTimeout(() => authSugRefresh((tries || 0) + 1), 350); else authSugShow('');
          }
        }
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { authSugBack = true; authSugRefresh(); } });
        // The suggestion only shows once there is a code to show. The phone has to allow reading what you copy first, and it
        // can only ask after a tap, so the first tap on the code page (a box, anywhere) asks once.
        let authSugAsked = false;
        document.addEventListener('pointerdown', async (e) => {
          if (authSugAsked) return;
          const panel = document.getElementById('auth-panel-verify');
          if (!panel || !panel.classList.contains('active')) return;
          if (!e.target.closest('#auth-panel-verify')) return;
          authSugAsked = true;
          try {
            if (navigator.permissions) { const st = await navigator.permissions.query({ name: 'clipboard-read' }); if (st.state !== 'prompt') { authSugRefresh(); return; } }
            const txt = await navigator.clipboard.readText();
            const m = String(txt || '').match(/\b\d{6}\b/);
            authSugShow(m ? m[0] : '');
          } catch (err) {}
        }, true);
        window.addEventListener('focus', () => authSugRefresh());
        function authOtpInput(e){
          const was = e.target.value, v = authOtpClean(was);
          if (was !== v) e.target.value = v;
          authOtpPaint();
          const err = document.getElementById('auth-verify-error'); if (err && v) err.classList.remove('show');
          if (v.length === 6) setTimeout(authKeypadDone, 150);
        }
        function authOtpKeydown(e){
          if (e.key === 'Enter' || e.key === 'Go') {
            e.preventDefault();
            const form = e.target.closest('form');
            if (form) { if (form.requestSubmit) form.requestSubmit(); else authSubmitVerify(e); }
          }
        }
        function authOtpPaste(e){
          const raw = (e.clipboardData || window.clipboardData).getData('text');
          if (!/[0-9]/.test(raw)) return;
          e.preventDefault();
          authOtpFill(raw);
        }
        let appConfirmModalAction = null; 
        function openAppConfirmModal(title, message, confirmLabel, action, iconType, cancelLabel){
          appConfirmModalAction = typeof action === 'function' ? action : null;
          // clear any hold button left from delete account
          document.getElementById('appConfirmHoldBtn')?.remove();
          document.getElementById('appConfirmExtraBtn')?.remove();
          const yesBtn = document.getElementById('appConfirmModalConfirmBtn');
          if (yesBtn) yesBtn.style.display = '';
          document.getElementById('appConfirmModalCancelBtn')?.style.removeProperty('display');
          // Icon in the red circle: sign-out gets the logout icon, everything else the trash can.
          const iconEl = document.getElementById('appConfirmModalIcon');
          if (iconEl) {
            const kind = iconType || (/sign\s*out|log\s*out/i.test(confirmLabel || '') ? 'logout' : 'trash');
            iconEl.innerHTML = Icon(kind, 'w-6 h-6');
          }
          const modal = document.getElementById('appConfirmModal');
          const titleEl = document.getElementById('appConfirmModalTitle');
          const messageEl = document.getElementById('appConfirmModalMessage');
          const btnEl = document.getElementById('appConfirmModalConfirmBtn');
          if (titleEl) titleEl.textContent = title || 'Are you sure?';
          if (messageEl) messageEl.textContent = message || '';
          if (btnEl) btnEl.textContent = confirmLabel || 'Confirm';
          const cancelBtnEl = document.getElementById('appConfirmModalCancelBtn');
          if (cancelBtnEl) cancelBtnEl.textContent = cancelLabel || 'Cancel';
          if (modal) modal.classList.remove('hidden');
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeAppConfirmModal(fromPopState));
        }
        function closeAppConfirmModal(fromPopState){
          const modal = document.getElementById('appConfirmModal');
          if (modal) modal.classList.add('hidden');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
        }
        // A second, quieter choice under the message of the question that is open now
        function appConfirmExtra(label, action){
          const msg = document.getElementById('appConfirmModalMessage');
          if (!msg) return;
          const b = document.createElement('button');
          b.type = 'button'; b.id = 'appConfirmExtraBtn'; b.textContent = label;
          b.style.cssText = 'display:block;width:100%;min-height:44px;margin:0 0 8px;font-size:14px;font-weight:600;color:#1e90ff;background:none;border:0;';
          b.onclick = function(){ closeAppConfirmModal(); appConfirmModalAction = null; setTimeout(action, 350); };
          msg.insertAdjacentElement('afterend', b);
        }
        function confirmAppConfirmYes(){
          closeAppConfirmModal();
          const action = appConfirmModalAction;
          appConfirmModalAction = null;
          if (action) action();
        }


        // ---- In-app text prompt (a sheet with a text box). Replaces the browser's prompt(), which installed
        // iOS web apps block, so the action silently did nothing. onSubmit gets the typed text. ----
        let appPromptModalAction = null;
        let appPromptReturnFocus = null;
        function openAppPromptModal(title, initialValue, onSubmit, opts){
          opts = opts || {};
          appPromptModalAction = typeof onSubmit === 'function' ? onSubmit : null;
          appPromptReturnFocus = document.activeElement;
          const modal = document.getElementById('appPromptModal');
          const titleEl = document.getElementById('appPromptModalTitle');
          const input = document.getElementById('appPromptModalInput');
          const area = document.getElementById('appPromptModalTextarea');
          const saveBtn = document.getElementById('appPromptModalSaveBtn');
          if (!modal || !input || !area) return;
          if (titleEl) titleEl.textContent = title || 'Edit';
          if (saveBtn) saveBtn.textContent = opts.saveLabel || 'Save';
          const field = opts.multiline ? area : input;
          input.classList.toggle('hidden', !!opts.multiline);
          area.classList.toggle('hidden', !opts.multiline);
          field.value = initialValue || '';
          field.placeholder = opts.placeholder || '';
          if (opts.maxLength) field.maxLength = opts.maxLength; else field.removeAttribute('maxlength');
          field.setAttribute('aria-labelledby', 'appPromptModalTitle');
          modal.classList.remove('hidden');
          if (typeof pushModalBackHandler === 'function') pushModalBackHandler(fromPopState => closeAppPromptModal(fromPopState));
          setTimeout(() => { try { field.focus(); if (field.select) field.select(); } catch (e) {} }, 60);
        }
        function closeAppPromptModal(fromPopState){
          const modal = document.getElementById('appPromptModal');
          if (modal) modal.classList.add('hidden');
          if (typeof popModalBackHandler === 'function') popModalBackHandler(fromPopState);
          const back = appPromptReturnFocus; appPromptReturnFocus = null;
          if (back && back.isConnected && typeof back.focus === 'function') { try { back.focus(); } catch (e) {} }
        }
        function confirmAppPromptSave(){
          const input = document.getElementById('appPromptModalInput');
          const area = document.getElementById('appPromptModalTextarea');
          const field = (area && !area.classList.contains('hidden')) ? area : input;
          const value = field ? field.value : '';
          const action = appPromptModalAction;
          appPromptModalAction = null;
          closeAppPromptModal();
          if (action) action(value);
        }

        // Screen readers: a polite live region so toasts and "copied" confirmations are spoken
        function announceToScreenReader(text){
          if (!text) return;
          let r = document.getElementById('a11y-live');
          if (!r) {
            r = document.createElement('div');
            r.id = 'a11y-live';
            r.className = 'a11y-sr';
            r.setAttribute('role', 'status');
            r.setAttribute('aria-live', 'polite');
            r.setAttribute('aria-atomic', 'true');
            document.body.appendChild(r);
          }
          r.textContent = '';
          setTimeout(() => { r.textContent = String(text); }, 60);
        }
        // Esc closes the in-app confirm and prompt sheets
        document.addEventListener('keydown', function(e){
          if (e.key !== 'Escape') return;
          const p = document.getElementById('appPromptModal');
          if (p && !p.classList.contains('hidden')) { e.preventDefault(); closeAppPromptModal(); return; }
          const c = document.getElementById('appConfirmModal');
          if (c && !c.classList.contains('hidden')) { e.preventDefault(); closeAppConfirmModal(); }
        });

        // Alerts that only need an OK show as a dismissible top banner. On desktop, pop-ups sit in the
        // middle of the content area, between the left menu and right panel.
        // Desktop: dim and blur the page behind a centred notice (same look as the other desktop dialogs)
        function toastScrimShow(){
          if (document.getElementById('app-toast-scrim')) return;
          const sc = document.createElement('div');
          sc.id = 'app-toast-scrim';
          sc.addEventListener('click', () => { document.querySelectorAll('.app-toast').forEach(t => { try { t.click(); } catch (e) {} }); });
          document.body.appendChild(sc);
          const mo = new MutationObserver(() => {
            if (!document.querySelector('.app-toast.toast-center')) { sc.remove(); mo.disconnect(); }
          });
          mo.observe(document.body, { childList: true });
        }
        // Desktop-only look for plain notices (link copied, post published...): a card in the bottom-right corner
        // with a status icon, title, message, a close x and a timer bar. Phones keep the centred top notice.
        function deskToastStack(){
          let st = document.getElementById('desk-toast-stack');
          if (!st) { st = document.createElement('div'); st.id = 'desk-toast-stack'; document.body.appendChild(st); }
          return st;
        }
        function deskToastBuild(el){
          if (el.classList.contains('toast-desk')) return;
          const title = el.dataset.tTitle || '', body = el.dataset.tBody || '';
          const good = /copied|published|posted|saved|sent|done|updated|added|joined|enrolled|created|deleted|removed/i.test(title + ' ' + body);
          const icon = good
            ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>'
            : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.4"/></svg>';
          el.classList.add('toast-desk');
          el.dataset.origStyle = el.getAttribute('style') || '';
          el.dataset.origHtml = el.innerHTML;
          el.removeAttribute('style');
          el.style.setProperty('--dt-dur', (el.dataset.tDur || '6') + 's');
          el.innerHTML =
            '<div class="dt-icon">' + icon + '</div>' +
            '<div class="dt-text">' + (title ? '<div class="dt-title">' + escapeHtml(title) + '</div>' : '') +
            (body ? '<div class="dt-body">' + escapeHtml(body) + '</div>' : '') + '</div>' +
            '<button type="button" class="dt-x" aria-label="Close"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
            '<div class="dt-bar"></div>';
          deskToastStack().appendChild(el);
          // keep the newest few
          const all = deskToastStack().querySelectorAll('.toast-desk');
          if (all.length > 3) { try { all[0].remove(); } catch (e) {} }
        }
        function deskToastRestore(el){
          if (!el.classList.contains('toast-desk')) return;
          el.classList.remove('toast-desk');
          el.innerHTML = el.dataset.origHtml || '';
          el.setAttribute('style', el.dataset.origStyle || '');
          document.body.appendChild(el);
        }
        function placeToastInContent(el){
          if (!el) return;
          // Several top notices at once stack neatly instead of sitting on top of each other
          try {
            el.classList.add('app-toast');
            let off = 0;
            document.querySelectorAll('.app-toast:not(.toast-desk)').forEach(o => { if (o !== el && o.isConnected) off = Math.max(off, o.offsetTop + o.offsetHeight); });   // not the moving position: the first one may still be sliding in
            if (off > 0) el.style.top = Math.round(off + 8) + 'px';
          } catch (e) {}
          const place = () => {
            if (!el.isConnected) { window.removeEventListener('resize', place); if (el.__toastRO) { try { el.__toastRO.disconnect(); } catch (e) {} } return; }
            if (window.innerWidth < 1100) { try { deskToastRestore(el); } catch (e) {} el.classList.remove('toast-center'); el.style.marginTop = ''; el.style.left = ''; el.style.width = 'max-content'; el.style.maxWidth = 'calc(100% - 56px)'; return; }   // phones: small panel, centred
            // Desktop: a notice that only informs (nothing to tap or answer) sits at the top of the content area, no dimming.
            // A notice that carries an action or a choice sits in the middle with the page dimmed behind it like any dialog.
            const infoOnly = !el.querySelector('button, a, input, textarea, select, [onclick]') && !/confirm/i.test(el.id || '');
            if (infoOnly && el.dataset.deskToast === '1') {
              el.classList.remove('toast-center');
              try { deskToastBuild(el); } catch (e) {}
              return;
            }
            if (infoOnly) {
              el.classList.remove('toast-center');
              el.style.marginTop = '';
            } else {
              el.classList.add('toast-center');
              try { toastScrimShow(); } catch (e) {}
              try {
                let before = 0, seen = false;
                document.querySelectorAll('.app-toast:not(.toast-desk)').forEach(o => { if (o === el) seen = true; else if (!seen && o.isConnected) before++; });
                el.style.marginTop = before ? (before * 84) + 'px' : '';
              } catch (e) {}
            }
            const nav = document.getElementById('desktop-nav');
            const rp = document.getElementById('desktop-right-panel');
            let l = 0, r = window.innerWidth;
            try {
              if (nav) { const b = nav.getBoundingClientRect(); if (b.width > 0 && b.right < window.innerWidth) l = Math.max(l, b.right); }
              if (rp) { const b = rp.getBoundingClientRect(); if (b.width > 0 && b.left > l) r = Math.min(r, b.left); }
            } catch (e) {}
            const w = Math.max(0, r - l);
            el.style.left = Math.round(l + w / 2) + 'px';
            el.style.width = 'max-content';
            el.style.maxWidth = Math.max(240, Math.min(560, Math.round(w * 0.8))) + 'px';
          };
          place();
          window.addEventListener('resize', place);
          try {
            if (typeof ResizeObserver !== 'undefined') {
              const ro = new ResizeObserver(place); el.__toastRO = ro;
              ['desktop-nav', 'desktop-right-panel'].forEach(id => { const n = document.getElementById(id); if (n) ro.observe(n); });
            }
          } catch (e) {}
        }
        function shortToast(t, n){ t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '\u2026' : t; }
        function openAppAlertModal(message, title, onClose){
          const el = document.createElement('div');
          el.className = 'fixed left-1/2 -translate-x-1/2 z-50 bg-white rounded-2xl shadow-lg px-3 py-2 flex items-start gap-3';
          message = shortToast(message, 220); if (title) title = shortToast(title, 90);
          // Tapping something repeatedly must not pile up the same notice: if it is already showing, leave it be
          const toastKey = (title || '') + '|' + (message || '');
          if (Array.from(document.querySelectorAll('.app-toast')).some(o => o.isConnected && o.dataset.toastKey === toastKey)) return;
          el.dataset.toastKey = toastKey;
          el.dataset.deskToast = '1'; el.dataset.tTitle = title || ''; el.dataset.tBody = message || ''; el.dataset.tDur = '6';
          el.style.cssText = 'top:calc(env(safe-area-inset-top, 12px) + 12px); width:max-content; min-width:min(220px, calc(100% - 32px)); max-width:min(480px, calc(100% - 32px)); box-shadow:0 10px 30px rgba(0,0,0,.18);';
          const hasTitle = !!(title && title.trim());
          el.innerHTML = `
            <div class="min-w-0 flex-1 text-center">
              ${hasTitle ? `<div class="text-sm text-[${NAVY}]">${escapeHtml(title)}</div>` : ''}
              <div class="${hasTitle ? 'text-xs text-gray-500' : `text-sm text-[${NAVY}]`}">${escapeHtml(message || '')}</div>
            </div>`;
          el.setAttribute('role', 'status');
          document.body.appendChild(el);
          placeToastInContent(el);
          announceToScreenReader((hasTitle ? title + '. ' : '') + (message || ''));
          let dismissed = false;
          const dismiss = () => {
            if (dismissed) return;
            dismissed = true;
            el.remove();
            if (typeof onClose === 'function') onClose();
          };
          el.style.cursor = 'pointer';
          el.addEventListener('click', dismiss);   // tap anywhere on the notice to close it
          enableSwipeDismiss(el, dismiss, 'translateX(-50%)');
          setTimeout(dismiss, 6000);
        }

        const BYE_ART = { body: 'data:image/webp;base64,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', arm: 'data:image/webp;base64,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', sad: 'data:image/webp;base64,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' };
        // Shared full-screen cover for the Sign Out and Delete Account transitions
        function authTransitionLoadingHTML(text, iconName){
          const del = iconName === 'trash';
          const out = iconName === 'logout';
          // Only Sign out and Delete account use the new screen; anything else keeps the plain spinner
          if (!del && !out) {
            return `
            <div style="position:relative;width:84px;height:84px;">
              <div style="position:absolute;inset:0;border-radius:9999px;background:conic-gradient(from 90deg, ${NAVY}, ${ROYAL} 45%, rgba(10,37,64,0.12) 45%, rgba(10,37,64,0.12) 100%);-webkit-mask:radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px));mask:radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px));animation:classroom-spin .8s linear infinite;"></div>
              <div style="position:absolute;inset:10px;background:#ffffff;border-radius:9999px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(10,37,64,0.18);">
                ${gradIcon(Icon(iconName || 'user','w-8 h-8'))}
              </div>
            </div>
            <div class="mt-4 text-sm font-semibold text-gray-500 font-display" id="auth-transition-loading-text">${text}</div>`;
          }
          // One quiet page: Logoligi waves goodbye (or looks sad when the account is being deleted) over a moving line
          const her = del
            ? `<img src="${BYE_ART.sad}" alt="" class="so-sad">`
            : `<svg viewBox="0 0 542 640" aria-hidden="true"><image href="${BYE_ART.arm}" width="542" height="640" class="so-arm"/><image href="${BYE_ART.body}" width="542" height="640"/><circle cx="162" cy="92" r="32" fill="#1b1e5c"/><circle cx="150" cy="80" r="10.500" fill="#fff"/><circle cx="174" cy="105" r="4.500" fill="#fff" opacity=".6"/><circle cx="318" cy="92" r="32" fill="#1b1e5c"/><circle cx="306" cy="80" r="10.500" fill="#fff"/><circle cx="330" cy="105" r="4.500" fill="#fff" opacity=".6"/></svg>`;
          return `<style>
            #auth-transition-loading:has(.so){background:#fff !important}
            body.dark-mode #auth-transition-loading:has(.so),html.dark-mode #auth-transition-loading:has(.so){background:#121212 !important}
            .so{display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 28px;color:#0a2540;font-family:'Montserrat',system-ui,sans-serif;animation:soIn .3s ease both}
            .so-her{height:168px;transform-origin:50% 100%;animation:soUp .5s cubic-bezier(.2,1.3,.4,1) both}.so-her svg,.so-her img{height:100%;width:auto;display:block;overflow:visible}
            .so-arm{transform-origin:405px 320px;animation:soWave .5s ease-in-out .35s 8 alternate}
            .so-t{margin-top:22px;font:400 23px/1.2 'Gendy','Montserrat',sans-serif}
            .so-p{margin-top:8px;font-size:14px;line-height:1.5;color:#5d6675;max-width:270px}
            .so-bar{width:132px;height:4px;border-radius:2px;background:#e3eefa;margin-top:26px;overflow:hidden}.so-bar i{display:block;width:45%;height:100%;border-radius:2px;background:#1e90ff;animation:soBar 1.1s ease-in-out infinite}
            .so.del .so-bar{background:#fbe3e3}.so.del .so-bar i{background:#dc2626}
            body.dark-mode .so,html.dark-mode .so{color:#f2f2f2}body.dark-mode .so-p,html.dark-mode .so-p{color:#a3a9b5}body.dark-mode .so-bar,html.dark-mode .so-bar{background:#2c2c2e}
            @keyframes soIn{from{opacity:0}}@keyframes soUp{from{transform:translateY(22px) scale(.94)}}@keyframes soWave{from{transform:rotate(-7deg)}to{transform:rotate(15deg)}}@keyframes soBar{from{transform:translateX(-110%)}to{transform:translateX(240%)}}
            @media (prefers-reduced-motion:reduce){.so,.so-her,.so-arm{animation:none}.so-bar i{animation-duration:3s}}
          </style>
          <div class="so${del ? ' del' : ''}" role="status" aria-live="polite">
            <div class="so-her">${her}</div>
            <div class="so-t">${del ? 'Deleting your account' : 'See you soon'}</div>
            <div class="so-p">${del ? 'Please keep the app open.' : 'Signing you out'}</div>
            <div class="so-bar"><i></i></div>
          </div>`;
        }
        // Both Sign Out and Delete Account keep this cover up for at least this long once shown,
        // even if the underlying work (or the #auth-gate fade it's covering) finishes sooner
        const AUTH_TRANSITION_MIN_MS = 2000;
        let authTransitionShownAt = 0;
        let authTransitionDotTimer = null;
        function showAuthTransitionLoading(text, iconName, skeletonMode){
          const el = document.getElementById('auth-transition-loading');
          if (!el) return;
          authTransitionShownAt = Date.now();
          el.classList.toggle('skeleton-mode', !!skeletonMode);
          // 'plain' = same full-screen cover, but empty: a blank white (or dark) page with no
          // skeleton
          el.classList.toggle('plain-mode', skeletonMode === 'plain');
          if (!skeletonMode) el.classList.remove('skel-desktop-mode');
          if (skeletonMode) {
            // This skeleton can show before authEnterApp() applies the saved theme, so it used to
            // flash white first and turn dark later.
            try {
              if ((typeof stitchResolveTheme === 'function' ? stitchResolveTheme() === 'dark' : localStorage.getItem('stitchTheme') === 'dark')) {
                document.body.classList.add('dark-mode');
                document.documentElement.classList.add('dark-mode');
                if (typeof applyThemeColorMeta === 'function') applyThemeColorMeta();
              }
            } catch (e) {}
            if (authTransitionDotTimer) { clearInterval(authTransitionDotTimer); authTransitionDotTimer = null; }
            const desk = skeletonMode !== 'plain' && typeof isDesktopLayout === 'function' && isDesktopLayout();
            el.classList.toggle('skel-desktop-mode', desk);
            el.innerHTML = skeletonMode === 'plain' ? '' : window.stitchBS.page();
            el.classList.remove('hidden');
            return;
          }
          el.innerHTML = authTransitionLoadingHTML(text, iconName);
          el.classList.remove('hidden');
          if (authTransitionDotTimer) clearInterval(authTransitionDotTimer);
          let dots = 0;
          authTransitionDotTimer = setInterval(() => {
            const txtEl = document.getElementById('auth-transition-loading-text');
            if (!txtEl) { clearInterval(authTransitionDotTimer); authTransitionDotTimer = null; return; }
            dots = (dots + 1) % 4;
            txtEl.textContent = text + '.'.repeat(dots);
          }, 350);
        }
        // `immediate` skips the AUTH_TRANSITION_MIN_MS floor entirely
        function hideAuthTransitionLoading(immediate){
          if (immediate) {
            if (authTransitionDotTimer) { clearInterval(authTransitionDotTimer); authTransitionDotTimer = null; }
            const el = document.getElementById('auth-transition-loading');
            if (el) { el.classList.add('hidden'); el.classList.remove('skeleton-mode'); el.classList.remove('plain-mode'); el.classList.remove('skel-desktop-mode'); }
            return;
          }
          const elapsed = Date.now() - authTransitionShownAt;
          const remaining = AUTH_TRANSITION_MIN_MS - elapsed;
          if (remaining > 0) { setTimeout(hideAuthTransitionLoading, remaining); return; }
          if (authTransitionDotTimer) { clearInterval(authTransitionDotTimer); authTransitionDotTimer = null; }
          const el = document.getElementById('auth-transition-loading');
          if (el) { el.classList.add('hidden'); el.classList.remove('skeleton-mode'); el.classList.remove('plain-mode'); el.classList.remove('skel-desktop-mode'); }
        }

        function authSignOut(){
          openAppConfirmModal('Sign out of Stittch?', "You'll need to log back in to access your account.", 'Sign Out', function(){
            overlayHistoryPushed = false;
            window.__stitchFreshSignup = false;
            showAuthTransitionLoading('Signing out', 'logout');
            // Persist any unsaved state and end the Supabase session in the background
            (async () => {
              const sb = getSupabaseClient();
              if (typeof saveUserStateNow === 'function') { try { await saveUserStateNow(); } catch (e) {} }
              if (sb) { try { await sb.auth.signOut(); } catch (e) {} }
              // SECURITY: wipe this account's in-memory data (profile, posts, chats, notes, ...) by
              // reloading the page, so the next account that logs in on this device can never
              // inherit it (or have it uploaded into their own account).
              try {
                Object.keys(localStorage).forEach(function(k){ if (/^sb-.*-auth-token/.test(k)) localStorage.removeItem(k); });
              } catch (e) {}
              try { location.reload(); } catch (e) {}
            })();
            resetCachedAuthUser();
            // Reset every in-memory glimpse/story global back to a clean slate
            if (typeof stories !== 'undefined') stories = [{ id:0, name:'Glimpse', icon:'person', bg:'', mine:true }];
            if (typeof myGlimpses !== 'undefined') myGlimpses = [];
            if (typeof myGlimpsesViewed !== 'undefined') myGlimpsesViewed = false;
            if (typeof remoteGlimpsesLoaded !== 'undefined') remoteGlimpsesLoaded = false;
            if (typeof closeMyGlimpseMenu === 'function') closeMyGlimpseMenu();
            if (typeof currentStoryId !== 'undefined') currentStoryId = null;
            if (typeof currentItemIndex !== 'undefined') currentItemIndex = 0;
            if (typeof viewedGlimpsesThisSession !== 'undefined') viewedGlimpsesThisSession.clear();
            if (typeof resetGlimpseSeenServer === 'function') resetGlimpseSeenServer();
            // Belt-and-suspenders alongside invalidateFeedAndProfileCaches below: a signed-out
            // account's cached feed snapshot (used to show something instantly on a slow reconnect --
            if (typeof clearAllFeedCaches === 'function') clearAllFeedCaches();
            if (typeof clearAllProfileCaches === 'function') clearAllProfileCaches();
            // A cached-but-detached Home feed or Profile screen node (see switchTab in core.js) still
            // has this account's posts baked into its DOM. Without clearing it here, that node could
            if (typeof invalidateFeedAndProfileCaches === 'function') invalidateFeedAndProfileCaches();
            if (typeof careerStartProfile !== 'undefined') careerStartProfile = null;
            // Show the login screen (full-screen, on top of everything) BEFORE closing the settings
            // overlay
            window.__stitchInApp = false;
            authShowLogin();
            const gate = document.getElementById('auth-gate');
            if (gate) { gate.classList.remove('auth-gone'); gate.classList.remove('auth-hidden'); }
            closeOverlay();
            // Reset the tab underneath the (now-covering) login screen back to Home
            if (typeof switchTab === 'function') switchTab(0);
            // #auth-gate is now fully opaque and mid fade-in
            setTimeout(hideAuthTransitionLoading, 220);
          });
        }
        function authDeleteAccountNow(){
          (function(){
              overlayHistoryPushed = false;
              // Same cover as Sign Out
              showAuthTransitionLoading('Deleting account', 'trash');
              (async () => {
                let deletingUser = null;
                try { deletingUser = await getCachedAuthUser(); } catch (e) {}
                const result = (typeof deleteAccountRemote === 'function')
                  ? await deleteAccountRemote()
                  : { ok: false, error: 'Account deletion is not set up yet.' };
                if (!result.ok) {
                  hideAuthTransitionLoading();
                  openAppAlertModal(
                    result.error || "We couldn't delete your account. Please try again.",
                    "Couldn't delete account"
                  );
                  return;
                }
                // From here on this identity can only come back through full sign-up/onboarding.
                authAddTombstone(deletingUser);
                authClearOnboardedFlags(deletingUser);
                try {
                  const sb = getSupabaseClient();
                  if (sb) await sb.auth.signOut().catch(() => {});
                  if (window.storage) await window.storage.delete('gameProgress', false);
                } catch (e) {  }
                // Account is gone
                if (typeof clearAllFeedCaches === 'function') clearAllFeedCaches();
                if (typeof clearAllProfileCaches === 'function') clearAllProfileCaches();
                // Same minimum-visible-time rule as hideAuthTransitionLoading above
                const elapsed = Date.now() - authTransitionShownAt;
                const remaining = AUTH_TRANSITION_MIN_MS - elapsed;
                setTimeout(() => location.reload(), Math.max(0, remaining));
              })();
          })();
        }

        // Delete-account confirm sheet: Cancel or Delete
        function authDeleteAccount(){
          closeDeleteAccountSheet();
          // Same sheet as "Sign out": same title style, position and pill buttons
          (window.__stitchSheetConfirm || openAppConfirmModal)('Delete account?', 'Your profile, posts, chats and course progress will be permanently removed. This can\u2019t be undone.', 'Delete', function(){ authDeleteAccountNow(); }, 'trash');
          // swap the normal red button for hold to delete
          const yes = document.getElementById('appConfirmModalConfirmBtn');
          if (!yes) return;
          yes.style.display = 'none';
          document.getElementById("appConfirmModalCancelBtn")?.style.setProperty("display","none");
          yes.insertAdjacentHTML('beforebegin', String.raw`<button id="appConfirmHoldBtn" class="hold-btn hold-danger text-center" style="flex:1;min-width:0;align-self:stretch" data-hold-label="Keep holding…" data-hold-done="Deleting…" aria-label="Delete account. Press and hold to confirm" onpointerdown="stitchHoldStart(event,this,1200,function(){closeAppConfirmModal();authDeleteAccountNow()})" onpointerup="stitchHoldEnd(this)" onpointerleave="stitchHoldEnd(this)" onpointercancel="stitchHoldEnd(this)" onkeydown="stitchHoldKey(event,this,1200,function(){closeAppConfirmModal();authDeleteAccountNow()})" onkeyup="stitchHoldEnd(this)" oncontextmenu="return false"><span>Hold to delete account</span></button>`);
        }
        function deleteAccountSheetInput(v){
          const ok = String(v || '').trim().toUpperCase() === 'DELETE';
          const btn = document.getElementById('delete-account-confirm');
          if (btn) { btn.style.background = ok ? '#dc2626' : '#fca5a5'; btn.dataset.ok = ok ? '1' : '0'; }
        }
        function deleteAccountSheetConfirm(){
          const btn = document.getElementById('delete-account-confirm');
          if (!btn) return;
          closeDeleteAccountSheet();
          authDeleteAccountNow();
        }
        // closeDeleteAccountSheet lives in profile.js (the pull-up sheet). An older copy here used to replace it, so the
        // sheet could never close: dragging it down left it stuck at the bottom of the screen.
        async function authSubmitLogin(e){
          if (e) e.preventDefault();
          const email = document.getElementById('auth-li-email').value.trim();
          const err = document.getElementById('auth-login-error');

          if (!email) { err.textContent = 'Enter your email to continue.'; err.classList.add('show'); stitchShake(document.getElementById('auth-li-email')); return; }
          if (!isValidEmail(email)) { err.textContent = 'Enter a valid email address (e.g. name@example.com).'; err.classList.add('show'); stitchShake(document.getElementById('auth-li-email')); return; }

          const sb = getSupabaseClient();
          if (!sb) { err.textContent = 'Sign-in backend is not configured yet.'; err.classList.add('show'); return; }
          err.classList.remove('show');
          // No password: authShowVerify (below) sends the one-time email code itself (see
          // authSendOtp), and the code is the entire authentication
          authShowVerify(email);
        }
        let authSubmittingVerify = false;
        async function authSubmitVerify(e){
          if (e) e.preventDefault();
          const gateV = document.getElementById('auth-gate');
          if (gateV && gateV.classList.contains('auth-verify-entry')) { authVerifySendCode(); return; }
          if (authSubmittingVerify) return;
          const entered = authOtpClean((document.getElementById('auth-otp') || {}).value);
          const err = document.getElementById('auth-verify-error');
          if (entered.length < 6) {
            err.textContent = 'Enter the full 6-digit code.';
            err.classList.add('show');
            return;
          }
          const sb = getSupabaseClient();
          if (!sb) { err.textContent = 'Sign-in backend is not configured yet.'; err.classList.add('show'); return; }
          // Only the code of the newest tap may verify
          if (authOtpSending) { try { await authOtpSending; } catch (e) {} if (authSubmittingVerify) return; }
          if (!authOtpReady) {
            authOtpSet('');
            authOtpNote(authOtpDueAt ? authOtpWaitText() : 'That code no longer works. Tap Resend code to get a new one.', '#b45309');
            authOtpShake(); const first = document.getElementById('auth-otp'); if (first) first.focus();
            return;
          }
          err.classList.remove('show'); err.style.color = '';
          authSubmittingVerify = true;
          // No full-screen "Verifying" cover here anymore. Stay on the same panel with the code
          // boxes disabled and an inline "Verifying..." on the button.
          { const el = document.getElementById('auth-otp'); if (el) el.disabled = true; }
          const verifyBtn = document.querySelector('#auth-panel-verify .auth-cta');
          const verifyBtnOriginalText = verifyBtn ? verifyBtn.textContent : '';
          if (verifyBtn) { verifyBtn.disabled = true; verifyBtn.style.opacity = '0.6'; verifyBtn.textContent = 'Verifying...'; }
          try {
            let error;
            ({ error } = await sb.auth.verifyOtp({
              email: authPendingEmail,
              token: entered,
              type: 'email'
            }));
            if (error) {
              console.error('OTP verify error:', error);
              err.textContent = /expired|invalid/i.test(error.message || '') ? 'That code is wrong or no longer works. Use the one in the newest email.' : (error.message && error.message !== '{}') ? error.message : 'That code is incorrect or expired.';
              err.classList.add('show');
              authOtpShake();
              return;
            }
            authMarkDeviceTrusted(authPendingEmail);
            try { showAuthTransitionLoading('', '', true); } catch (e) {}   // code accepted: the skeleton from here on
            // A code was just accepted for this email -- check whether it already has a Stittch profile
            let needsProfileSetup = await authCheckNeedsProfileSetup();
            if (needsProfileSetup === null) {
              await authAbortUnverifiedSignIn();
            } else if (needsProfileSetup) {
              authShowCompleteProfile();
            } else {
              await authEnterApp();
            }
          } finally {
            authSubmittingVerify = false;
            { const el = document.getElementById('auth-otp'); if (el) el.disabled = false; }
            if (verifyBtn) { verifyBtn.disabled = false; verifyBtn.style.opacity = ''; verifyBtn.textContent = verifyBtnOriginalText || 'Verify & Continue'; }
          }
        }
        // Decides whether the signed-in account still has to go through sign-up/onboarding
        async function authCheckNeedsProfileSetup(){
          const sb = getSupabaseClient();
          if (!sb) return null;
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              resetCachedAuthUser();
              const user = await getCachedAuthUser();
              if (user) {
                const { data, error } = await sb.from(PUBLIC_PROFILES_TABLE).select('user_id, username, deleted').eq('user_id', user.id).limit(1);
                if (!error) {
                  const row = (Array.isArray(data) && data.length > 0) ? data[0] : null;
                  // A trigger (create_public_profile_for_new_user) inserts a BLANK row the instant any auth
                  // user is created, so a row merely EXISTING proves nothing
                  const hasCompletedProfile = !!(row && row.deleted !== true && typeof row.username === 'string' && row.username.trim() !== '');
                  if (!hasCompletedProfile) {
                    // Brand-new / re-created account: wipe any leftover "onboarded" flags for this id.
                    authClearOnboardedFlags(user);
                    return true;
                  }
                  return false;
                }
              }
            } catch (e) { /* retry below */ }
            await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
          }
          return null;
        }
        // Couldn't confirm whether this account is set up: never guess "returning user"
        async function authAbortUnverifiedSignIn(){
          try { const sb = getSupabaseClient(); if (sb) await sb.auth.signOut().catch(() => {}); } catch (e) {}
          try { resetCachedAuthUser(); } catch (e) {}
          try { hideAuthTransitionLoading(); } catch (e) {}
          try { authShowLogin(); } catch (e) {}
          try { openAppAlertModal("We couldn't verify your account. Check your connection and try signing in again.", "Sign-in failed"); } catch (e) {}
        }
        // ---- Deleted-account tombstones ----
        function authReadTombstones(){
          try { const v = JSON.parse(localStorage.getItem('stitchDeletedAccounts') || '{}'); return { ids: v.ids || [], emails: v.emails || [] }; } catch (e) { return { ids: [], emails: [] }; }
        }
        function authWriteTombstones(t){ try { localStorage.setItem('stitchDeletedAccounts', JSON.stringify(t)); } catch (e) {} }
        function authAddTombstone(user){
          if (!user) return;
          const t = authReadTombstones();
          if (user.id && t.ids.indexOf(user.id) < 0) t.ids.push(user.id);
          const em = (user.email || '').toLowerCase();
          if (em && t.emails.indexOf(em) < 0) t.emails.push(em);
          authWriteTombstones(t);
        }
        function authIsDeletedTombstoned(user){
          if (!user) return false;
          const t = authReadTombstones();
          const em = (user.email || '').toLowerCase();
          return (user.id && t.ids.indexOf(user.id) >= 0) || (em && t.emails.indexOf(em) >= 0);
        }
        function authClearTombstone(user){
          if (!user) return;
          const t = authReadTombstones();
          const em = (user.email || '').toLowerCase();
          t.ids = t.ids.filter(i => i !== user.id);
          t.emails = t.emails.filter(e => e !== em);
          authWriteTombstones(t);
        }
        function authClearOnboardedFlags(user){
          try { if (user && user.id) localStorage.removeItem('stitchOnboarded:' + user.id); } catch (e) {}
          try {
            const sb = getSupabaseClient();
            if (sb && user && user.user_metadata && user.user_metadata.stitch_onboarded) sb.auth.updateUser({ data: { stitch_onboarded: false } }).catch(() => {});
          } catch (e) {}
        }
        function authIsOnboardedFlagSet(user){
          try {
            if (user && user.user_metadata && user.user_metadata.stitch_onboarded) return true;
            if (user && user.id && localStorage.getItem('stitchOnboarded:' + user.id) === '1') return true;
          } catch (e) {}
          return false;
        }
        // Records (on the account and on this device) that onboarding is finished, so signing back
        // in later never shows it again
        async function authMarkOnboarded(userArg){
          try {
            const sb = getSupabaseClient();
            const user = userArg || (sb ? await getCachedAuthUser() : null);
            if (!user || !user.id) return;
            // A deleted account can't be marked onboarded again until it completes sign-up.
            if (authIsDeletedTombstoned(user) && !authProfileJustCompleted) return;
            authClearTombstone(user);
            try { localStorage.setItem('stitchOnboarded:' + user.id, '1'); } catch (e) {}
            if (sb && !(user.user_metadata && user.user_metadata.stitch_onboarded)) {
              await sb.auth.updateUser({ data: { stitch_onboarded: true } });
            }
          } catch (e) { /* best-effort; the localStorage flag and the profile row still cover it */ }
        }
        let authCompletingProfile = false;
        let authProfileJustCompleted = false;
        // Submits the one-time "tell us about yourself" step for a new account, then shows the same
        // loading cover as elsewhere. The Continue button on "Almost there" locks and shows a spinner.
        function authSetCpBusy(on){
          const b = document.getElementById('auth-cp-submit');
          if (!b) return;
          const backPill = document.getElementById('auth-cp-back');
          if (backPill) backPill.disabled = !!on;
          if (on) {
            b.disabled = true;
            b.classList.add('auth-cta-busy');
            b.innerHTML = '<span class="auth-cta-spinner" aria-hidden="true"></span><span>Let\'s gooo!!!</span>';
          } else {
            b.disabled = false;
            b.classList.remove('auth-cta-busy');
            b.innerHTML = '<span>Finish</span>';
          }
        }
        // Live "Free / Taken" hint under the username box (checks 600ms after typing stops)
        let authCpUnameTimer = null, authCpUnameSeq = 0;
        function authCpUsernameInput(){
          const el = document.getElementById('auth-cp-username');
          const hint = document.getElementById('auth-cp-uhint');
          if (!el || !hint) return;
          clearTimeout(authCpUnameTimer);
          const v = el.value.trim();
          hint.className = 'auth-cp-uhint'; hint.textContent = '';
          if (v.length < 3 || USERNAME_INVALID_RE.test(v) || isReservedStitchIdentity(v)) return;
          const seq = ++authCpUnameSeq;
          authCpUnameTimer = setTimeout(async () => {
            let taken = false;
            try { taken = await isUsernameTaken(v); } catch (e) { return; }
            if (seq !== authCpUnameSeq) return;
            hint.className = 'auth-cp-uhint ' + (taken ? 'bad' : 'ok');
            hint.textContent = taken ? 'Taken' : 'Free';
          }, 600);
        }
        async function authSubmitCompleteProfile(e){
          if (e) e.preventDefault();
          if (authCompletingProfile) return;
          const fname = document.getElementById('auth-cp-fname').value.trim();
          const lname = document.getElementById('auth-cp-lname').value.trim();
          const username = document.getElementById('auth-cp-username').value.trim();
          const dobTyped = (document.getElementById('auth-cp-age') || { value: '' }).value.trim();
          // Typed as DD/MM/YYYY; kept as YYYY-MM-DD from here on
          const dobParsed = /^\d{2}\/\d{2}\/\d{4}$/.test(dobTyped) ? parseTypedDateDDMMYYYY(dobTyped, { allowFuture: true }) : { iso: '' };
          const ageRaw = dobParsed.iso || (dobTyped ? 'x' : '');
          const err = document.getElementById('auth-complete-profile-error');
          if (!fname || !lname || !username || !ageRaw) {
            err.textContent = 'Please fill in all fields.';
            err.classList.add('show');
            return;
          }
          // Date of birth (YYYY-MM-DD from the date picker). The age is worked out from it.
          const dobMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ageRaw);
          const dobDate = dobMatch ? new Date(+dobMatch[1], +dobMatch[2] - 1, +dobMatch[3]) : null;
          const dobOk = !!dobDate && dobDate.getFullYear() === +dobMatch[1] && dobDate.getMonth() === +dobMatch[2] - 1 && dobDate.getDate() === +dobMatch[3];
          if (!dobOk) {
            err.textContent = 'Enter your date of birth as DD/MM/YYYY (e.g. 07/02/2004).';
            err.classList.add('show');
            return;
          }
          const nowD = new Date();
          if (dobDate > nowD) {
            err.textContent = 'Your date of birth can\'t be in the future.';
            err.classList.add('show');
            return;
          }
          let ageNum = nowD.getFullYear() - dobDate.getFullYear();
          if (nowD.getMonth() < dobDate.getMonth() || (nowD.getMonth() === dobDate.getMonth() && nowD.getDate() < dobDate.getDate())) ageNum--;
          if (ageNum < 13) {
            err.textContent = 'You need to be at least 13 to use Stittch.';
            err.classList.add('show');
            return;
          }
          if (ageNum > 100) {
            err.textContent = 'Enter a valid date of birth.';
            err.classList.add('show');
            return;
          }
          if (!isValidName(fname) || !isValidName(lname)) {
            err.textContent = 'Names can only contain letters, spaces, hyphens, and apostrophes.';
            err.classList.add('show');
            return;
          }
          if (isReservedStitchIdentity(fname) || isReservedStitchIdentity(lname)) {
            err.textContent = '"Stittch" is reserved and can\'t be used as your name.';
            err.classList.add('show');
            return;
          }
          if (isReservedStitchIdentity(username)) {
            err.textContent = '"Stittch" is reserved and can\'t be used as your username.';
            err.classList.add('show');
            return;
          }
          if (USERNAME_INVALID_RE.test(username)) {
            err.textContent = 'Usernames can only contain letters, numbers, periods, and underscores.';
            err.classList.add('show');
            return;
          }
          authCompletingProfile = true;
          authSetCpBusy(true);
          let taken;
          try { taken = await isUsernameTaken(username); }
          catch (e2) { authCompletingProfile = false; authSetCpBusy(false); throw e2; }
          authCompletingProfile = false;
          if (taken) {
            authSetCpBusy(false);
            err.textContent = 'That username is already taken. Please choose another.';
            err.classList.add('show');
            return;
          }
          err.classList.remove('show');
          const fullName = `${fname} ${lname}`.trim();
          if (typeof profileData !== 'undefined') {
            profileData.name = fullName;
            profileData.username = username;
          }
          // No more questions after the name and username: the account is created right here
          if (typeof resetPosterAppDraft === 'function') resetPosterAppDraft();
          posterAppDraft.intent = 'explore';
          posterAppDraft.interests = [];
          authIntentPicks = new Set();
          authPendingPhotoBlob = null;
          authSubmittingPosterApp = true;
          const committed = await authCommitNewAccount();
          if (!committed) {
            authSubmittingPosterApp = false;
            authSetCpBusy(false);
            err.textContent = "We couldn't finish setting up your account. Check your connection and try again.";
            err.classList.add('show');
            return;
          }
          try { if (typeof submitPosterApplication === 'function') await submitPosterApplication(); } catch (e3) {}
          // Age is private: it goes to the owner-only profiles table and is never part of the public profile
          try {
            const sbAge = getSupabaseClient();
            const uAge = await getCachedAuthUser();
            if (sbAge && uAge) await sbAge.from('profiles').upsert({ user_id: uAge.id, age: ageNum }, { onConflict: 'user_id' });
          } catch (e4) {}
          // Also keep the date of birth itself (private, same owner-only table) so the age never goes stale.
          // Skipped quietly if the table has no date_of_birth column yet.
          try {
            const sbDob = getSupabaseClient();
            const uDob = await getCachedAuthUser();
            if (sbDob && uDob) await sbDob.from('profiles').upsert({ user_id: uDob.id, date_of_birth: ageRaw }, { onConflict: 'user_id' });
          } catch (e5) {}
          authSubmittingPosterApp = false;
          await authEnterApp();
          hideAuthTransitionLoading(true);
        }
        // ---- Help, Privacy, Terms, Contact and Report: one page design for all of them (before sign-in and from the website footer) ----
        // Logoligi on each page: listening, not peeking, holding up the page
        const INFO_HER = { help: 'data:image/webp;base64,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', privacy: 'data:image/webp;base64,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', terms: 'data:image/webp;base64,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' };
        const INFO_TABS = [['help', 'Help'], ['privacy', 'Privacy'], ['terms', 'Terms']];
        const INFO_CSS = `
          .ipg{--ink:#0f1f33;--soft:#3d5068;--mute:#5b6b80;--line:#dbe7f3;--bg:#fff;--tint:#eaf4fe;--sky:#cbe7ff;--blue:#1577e6;--on:#fff;min-height:100%;background:var(--bg);color:var(--ink);font:400 16px/1.65 'Montserrat',system-ui,sans-serif;text-align:left}
          body.dark-mode .ipg{--ink:#f2f2f2;--soft:#c9ccd2;--mute:#a3a8b1;--line:#3a3a3a;--bg:#121212;--tint:#1e1e1e;--sky:#1e1e1e;--blue:#6db6ff;--on:#121212}
          .ipg *{box-sizing:border-box}.ipg button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;margin:0}
          .ipg :focus-visible{outline:3px solid #ffc83d;outline-offset:2px}
          .ipg-h{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);padding-top:env(safe-area-inset-top,0px)}
          .ipg-h>div,.ipg-top>div,.ipg-m{max-width:1080px;margin:0 auto;padding-left:20px;padding-right:20px}
          .ipg-h>div{display:flex;align-items:center;gap:6px;height:62px}
          .ipg .ipg-b{width:44px;height:44px;margin-left:-11px;display:grid;place-items:center;color:#1e90ff;flex:none}
          .ipg-t{display:flex;gap:8.5px;margin-left:auto}.ipg .ipg-t button{position:relative;height:37.6px;padding:0 15px;font:600 13px/1.2 'Gendy','Montserrat',sans-serif;white-space:nowrap;color:#1f2937;background:#fff;border:1px solid rgba(156,163,175,.45);border-radius:12px}.ipg .ipg-t button::after{content:'';position:absolute;inset:-5px -4px}.ipg .ipg-t button[aria-current]{background:#eef6ff;border-color:#1e90ff;color:#1e90ff}@supports (corner-shape:squircle){.ipg .ipg-t button{corner-shape:squircle;border-radius:16px}}body.dark-mode .ipg .ipg-t button{background:#1e1e1e;color:#f2f2f2}body.dark-mode .ipg .ipg-t button[aria-current]{background:rgba(30,144,255,.16);color:#6db6ff}
          .ipg-top{background:var(--sky);padding:44px 0 38px}.ipg-top h1{font:400 30px/1.2 'Gendy','Montserrat',sans-serif;margin:0;color:var(--ink)}.ipg-top p{margin:10px 0 0;color:var(--soft);max-width:34em}
          .ipg-m{padding-top:28px;padding-bottom:72px}
          .ipg-toc{border:1px solid var(--line);margin-bottom:28px}.ipg-toc summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:14px 16px;font-weight:600}.ipg-toc summary::-webkit-details-marker{display:none}.ipg-toc svg{transition:transform .2s}.ipg-toc[open] summary svg{transform:rotate(180deg)}
          .ipg-toc div{padding:0 8px 10px}.ipg .ipg-toc div button{display:flex;gap:10px;width:100%;text-align:left;padding:10px 8px;font-size:15px;line-height:1.4;color:var(--soft)}.ipg-toc div button span{min-width:20px;color:var(--mute);font-variant-numeric:tabular-nums}.ipg .ipg-toc div button[aria-current]{color:var(--blue);font-weight:600}
          .ipg-s{scroll-margin-top:84px;margin-bottom:36px}.ipg .ipg-s:first-child h2{border-top:0;padding-top:0}.ipg-s h2{font:600 19px/1.35 'Montserrat',sans-serif;color:var(--ink);margin:0 0 10px;padding-top:26px;border-top:1px solid var(--line)}.ipg-s p{margin:0 0 14px;color:var(--soft);max-width:68ch;overflow-wrap:anywhere}.ipg-s strong{color:var(--ink);font-weight:600}.ipg-s .k>strong:first-child{display:block}.ipg-s a,.ipg-top a{color:var(--blue);text-decoration:underline;text-underline-offset:3px}
          .ipg-q{display:flex;align-items:center;gap:12px;background:var(--bg);padding:0 16px;height:56px;margin-top:22px;max-width:560px;color:var(--mute)}body.dark-mode .ipg-q{background:#2b2b2b}.ipg .ipg-q input.ipg-i.ipg-i.ipg-i.ipg-i{-webkit-appearance:none!important;appearance:none!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;flex:1;min-width:0;height:100%;border:0;outline:0;background:none;font:400 16px 'Montserrat',sans-serif;color:var(--ink);box-shadow:none;padding:0}.ipg-q:focus-within{box-shadow:0 0 0 3px var(--blue)}.ipg-q input::placeholder{color:var(--mute);opacity:1}
          .ipg-c{margin-bottom:34px}.ipg-c>h2{font:400 21px/1.25 'Gendy','Montserrat',sans-serif;margin:0 0 6px;color:var(--ink)}.ipg-c details{border-bottom:1px solid var(--line)}.ipg-c summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:17px 0;font-weight:600;line-height:1.45}.ipg-c summary::-webkit-details-marker{display:none}.ipg-c summary svg{flex:none;color:var(--mute);transition:transform .2s}.ipg-c details[open] summary svg{transform:rotate(180deg)}.ipg-c details p{margin:0 0 20px;color:var(--soft);max-width:66ch}
          .ipg-call{background:var(--tint);padding:24px 20px}.ipg-call h2{font:400 21px/1.25 'Gendy','Montserrat',sans-serif;margin:0;color:var(--ink)}.ipg-call p{margin:8px 0 18px;color:var(--soft);max-width:60ch}.ipg-call div{display:flex;flex-wrap:wrap;gap:10px}.ipg-call a{display:inline-flex;align-items:center;justify-content:center;height:50px;padding:0 22px;border-radius:15px;font-weight:600;font-size:15px;text-decoration:none;background:var(--blue);color:var(--on)}.ipg-call a+a{background:var(--bg);color:var(--blue)}
          .ipg-none{color:var(--soft);padding:6px 0 26px;margin:0}
          @media(max-width:359px){.ipg-t{gap:6px}.ipg .ipg-t button{padding:0 12px}}
          @media(min-width:900px){.ipg-top{padding:64px 0 56px}.ipg-top h1{font-size:42px}.ipg-top p{font-size:18px}.ipg-m{padding-top:52px}.ipg-m.two{display:grid;grid-template-columns:270px minmax(0,1fr);gap:72px;align-items:start}.ipg-toc{position:sticky;top:92px;border:0;margin:0;max-height:calc(100vh - 120px);overflow-y:auto}.ipg-toc summary{pointer-events:none;padding:0 8px 8px}.ipg-toc summary svg{display:none}.ipg-call{padding:30px 32px}.ipg-s h2{font-size:22px}.ipg-s p,.ipg-c details p{font-size:16.5px}}
  /* the app's search bar corner */
  .ipg-q,.ipg-toc{border-radius:15px}@supports (corner-shape:squircle){.ipg-q,.ipg-toc{corner-shape:squircle;border-radius:20px}}@media(min-width:900px){.ipg-toc{border-radius:0}}
  /* white top, with Logoligi standing on the line (or sitting on the search bar) */
  .ipg-top{background:var(--bg)}.ipg-top>div{position:relative}.ipg-top h1,.ipg-top p{padding-right:112px}.ipg-q{position:relative;border:1px solid #d9dee7}body.dark-mode .ipg-q{border-color:#3a3a3a}
  .ipg .ipg-her{position:absolute;right:26px;bottom:-1px;width:auto;height:108px;max-width:none;pointer-events:none;transform-origin:50% 100%;animation:ipgHer 3.400s ease-in-out infinite}@keyframes ipgHer{50%{transform:scale(1.02,.975)}}
  .ipg-top.help .ipg-her{bottom:53px;right:38px;height:104px}.ipg-top.terms .ipg-her{height:150px;right:20px}.ipg-top.help{padding-bottom:0}.ipg-top.privacy,.ipg-top.terms{padding-bottom:0}.ipg-top.privacy>div,.ipg-top.terms>div{padding-bottom:38px}.ipg-top.legal+.ipg-m{padding-top:0}
  @media(max-width:899px){.ipg-top.legal p{font-size:14.5px;padding-right:100px}}
  @media(min-width:900px){.ipg-top h1,.ipg-top p{padding-right:0}.ipg-top.help .ipg-her,.ipg-top.privacy .ipg-her{height:190px;right:44px;bottom:0}.ipg-top.terms .ipg-her{height:212px;right:44px;bottom:0}.ipg-top.legal>div{min-height:158px}.ipg-top.help>div{padding-bottom:44px}.ipg-top+.ipg-m,.ipg-top.legal+.ipg-m{padding-top:48px;position:relative}.ipg-top+.ipg-m::before{content:'';position:absolute;top:0;left:20px;right:20px;border-top:1px solid var(--line)}}
  /* phones: smaller Gendy, and Logoligi sized to match */
  @media(max-width:599px){.ipg-top h1{font-size:24px}.ipg-c>h2,.ipg-call h2{font-size:18px}.ipg-top.help p{text-wrap:balance;font-size:15px;padding-right:104px}.ipg-top.privacy>div,.ipg-top.terms>div{padding-bottom:42px}.ipg-top.terms .ipg-her{height:138px}.ipg-top.privacy .ipg-her{height:104px}}
          @media(prefers-reduced-motion:reduce){.ipg *{transition:none!important;animation:none!important}}`;
        const infoIcon = (d, s) => `<svg viewBox="0 0 24 24" width="${s || 22}" height="${s || 22}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
        const INFO_DOWN = infoIcon('<path d="M6 9l6 6 6-6"/>', 20);
        const infoEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const INFO_MAIL = () => (typeof LEGAL_SUPPORT_EMAIL !== 'undefined') ? LEGAL_SUPPORT_EMAIL : 'support@stittch.com';
        function infoLegalHTML(kind){
          const secs = kind === 'privacy' ? legalPrivacySections() : legalTermsSections();
          const mail = INFO_MAIL(), link = (p) => p.split(mail).join(`<a href="mailto:${mail}">${mail}</a>`);
          const cut = (t) => { const m = /^(\d+)\.\s*(.*)$/.exec(t); return m ? [m[1], m[2]] : ['', t]; };
          return `<div class="ipg-m two"><details class="ipg-toc"${window.innerWidth >= 900 ? ' open' : ''}><summary>On this page${INFO_DOWN}</summary><div>${secs.map((s, i) => `<button type="button" data-go="${i}"><span>${cut(s[0])[0]}</span>${cut(s[0])[1]}</button>`).join('')}</div></details>
            <div>${secs.map((s, i) => `<section class="ipg-s" data-sec="${i}"><h2>${s[0]}</h2>${s[1].map(p => `<p${/^<strong>[^<]*[.:]<\/strong>/.test(p) ? ' class="k"' : ''}>${link(p)}</p>`).join('')}</section>`).join('')}</div></div>`;
        }
        function infoFaq(){
          const cats = (typeof helpFAQData !== 'undefined' ? helpFAQData : []).map(c => ({ name: c.category, items: c.items.map(i => [i.q, i.a]) }));
          if (cats[0]) cats[0].items.push(['How do study groups work?', 'Start a collaboration in Messages and add the people you study with. Inside it you can make groups, set assignments and quizzes, and share files.']);
          if (cats[1]) cats[1].items.push(["Why didn't my upload make anything?", 'It usually means the file looked like a copy of something you already uploaded. Try again with the original file.']);
          return cats;
        }
        function infoFaqHTML(q){
          const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
          const h = infoFaq().map(c => {
            const it = c.items.filter(i => { const t = (i[0] + ' ' + i[1] + ' ' + c.name).toLowerCase(); return words.every(w => t.includes(w)); });
            return it.length ? `<section class="ipg-c"><h2>${infoEsc(c.name)}</h2>${it.map(i => `<details${words.length ? ' open' : ''}><summary>${infoEsc(i[0])}${INFO_DOWN}</summary><p>${infoEsc(i[1])}</p></details>`).join('')}</section>` : '';
          }).join('');
          return h || '<p class="ipg-none">No answer matches that. Try another word, or email us below and a real person will reply.</p>';
        }
        function infoCallHTML(title, text){
          const m = INFO_MAIL();
          return `<div class="ipg-call"><h2>${title}</h2><p>${text}</p><div><a href="mailto:${m}">Email ${m}</a><a href="mailto:${m}?subject=${encodeURIComponent('Problem on Stittch')}">Report a problem</a></div></div>`;
        }
        const INFO_PAGES = {
          help: { title: 'Help Center', head: 'How can we help?', sub: 'Search for an answer, or write to us.' },
          privacy: { title: 'Privacy Policy', head: 'Privacy Policy' },
          terms: { title: 'Terms of Service', head: 'Terms of Service' },
          contact: { title: 'Contact Us', head: 'Contact us', sub: 'Questions, feedback or just hello. We read every message.' },
          report: { title: 'Report an Issue', head: 'Report a problem', sub: 'Tell us what went wrong and we will look into it.' }
        };
        function infoBodyHTML(kind){
          if (kind === 'privacy' || kind === 'terms') return infoLegalHTML(kind);
          if (kind === 'help') return `<div class="ipg-m"><div data-faq>${infoFaqHTML('')}</div>${infoCallHTML('Still stuck?', 'A real person reads every message and usually replies within 24 hours. Write from the email on your Stittch account so we can find you.')}</div>`;
          return `<div class="ipg-m">${kind === 'report'
            ? infoCallHTML('What to put in your message', 'Say what you were trying to do, what happened instead, and which phone or browser you use. A screenshot helps. If someone is in danger or being abused, say so in the subject so we see it first.')
            : infoCallHTML('Write to us', 'We usually reply within 24 hours. If it is about your account, write from the email you use on Stittch so we can find you.')}</div>`;
        }
        // Draws a page into one of the two pre-login panels. The tabs swap pages in place, so nothing typed on the sign-up form is lost.
        function infoShow(m, kind, close){
          const p = INFO_PAGES[kind];
          if (!m || !p) return;
          if (!document.getElementById('ipg-css')) { const s = document.createElement('style'); s.id = 'ipg-css'; s.textContent = INFO_CSS; document.head.appendChild(s); }
          const legal = kind === 'privacy' || kind === 'terms';
          const upd = legal && typeof LEGAL_LAST_UPDATED !== 'undefined' ? 'Last updated ' + LEGAL_LAST_UPDATED : '';
          m.innerHTML = `<div class="ipg"><header class="ipg-h"><div><button type="button" class="ipg-b" aria-label="Back">${infoIcon('<path d="M19 12H5M12 19l-7-7 7-7"/>', 24)}</button>
            <nav class="ipg-t" aria-label="Help and policies">${INFO_TABS.map(t => `<button type="button" data-tab="${t[0]}"${t[0] === kind ? ' aria-current="page"' : ''}>${t[1]}</button>`).join('')}</nav></div></header>
            <div class="ipg-top ${kind}${legal ? ' legal' : ''}"><div>${INFO_HER[kind] ? `<img class="ipg-her" src="${INFO_HER[kind]}" alt="">` : ''}<h1>${p.head}</h1><p>${legal ? upd : p.sub}</p>${kind === 'help' ? `<label class="ipg-q">${infoIcon('<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500L21 21"/>')}<input type="text" inputmode="search" enterkeyhint="search" class="ipg-i bg-transparent" placeholder="Try payment, calls or profile" aria-label="Search help" autocomplete="off"></label>` : ''}</div></div>
            ${infoBodyHTML(kind)}</div>`;
          m.style.display = 'block'; m.classList.remove('hidden', 'legal-fixed'); m.scrollTop = 0;
          setStitchPageTitle(p.title);
          m.onclick = (e) => {
            const b = e.target.closest('button'); if (!b) return;
            if (b.classList.contains('ipg-b')) return close();
            if (b.dataset.tab) return infoShow(m, b.dataset.tab, close);
            if (b.dataset.go) {
              const d = m.querySelector('.ipg-toc'); if (d && window.innerWidth < 900) d.open = false;
              const s = m.querySelector(`[data-sec="${b.dataset.go}"]`);
              if (s) s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
            }
          };
          const q = m.querySelector('.ipg-q input'); if (q) q.oninput = () => { m.querySelector('[data-faq]').innerHTML = infoFaqHTML(q.value); };
          const secs = [...m.querySelectorAll('.ipg-s')], links = [...m.querySelectorAll('.ipg-toc [data-go]')];
          let tick = 0;
          m.onscroll = !secs.length ? null : () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; let n = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 140) n = i; }); links.forEach((l, i) => { if (i === n) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); }); };
        }
        // Someone who came from the website footer goes back to the website, not to the sign-in screen
        let infoCameFromSite = false;
        function infoHide(id){
          const m = document.getElementById(id);
          if (infoCameFromSite) { infoCameFromSite = false; history.back(); return; }
          if (m) { m.style.display = 'none'; m.classList.add('hidden'); }
          resetStitchPageTitle();
        }
        // ---- Terms screen (shown from the Get Started panel) ----
        function authShowTerms(){ infoShow(document.getElementById('auth-terms-modal'), 'terms', authHideTerms); }
        function authHideTerms(){ infoHide('auth-terms-modal'); }
        // ---- Landing page footer info + splash screen ----
        function openFooterInfo(kind){ infoShow(document.getElementById('footer-info-modal'), kind, closeFooterInfo); }
        function closeFooterInfo(){ infoHide('footer-info-modal'); }
        // Links from emails: /?info=help, /?info=privacy, /?info=terms, /?info=contact open that page, signed in or not
        function openInfoLink(){
          let k = null;
          try { const q = new URLSearchParams(window.location.search || ''); k = q.get('info'); if (!k) return; q.delete('info'); history.replaceState(null, '', window.location.pathname + (q.toString() ? '?' + q : '') + window.location.hash); } catch (e) { return; }
          if (!Object.prototype.hasOwnProperty.call(INFO_PAGES, k)) return;
          try { infoCameFromSite = history.length > 1 && !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
          if (k === 'terms') authShowTerms(); else openFooterInfo(k);
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openInfoLink); else openInfoLink();
        // The phone's sign-in window takes its top and bottom bar colour from the page's theme colour,
        // so in dark mode set it dark before leaving for Google / Apple (otherwise white bars show)
        function authDarkBarsBeforeRedirect(){
          try {
            const dark = document.documentElement.classList.contains('dark-mode') || document.body.classList.contains('dark-mode');
            if (!dark) return;
            if (typeof applyThemeColorMeta === 'function') applyThemeColorMeta();
            else document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.setAttribute('content', '#121212'); m.removeAttribute('media'); });
            const c = document.querySelector('meta[name="color-scheme"]'); if (c) c.setAttribute('content', 'dark');
            document.documentElement.style.backgroundColor = '#121212';
            document.body.style.backgroundColor = '#121212';
          } catch (e) {}
        }
        function authSetGoogleLoading(on){
          try {
            document.querySelectorAll('#auth-gate .auth-google-cta').forEach(function(b){
              b.classList.toggle('is-loading', !!on);
              b.disabled = !!on;
              b.setAttribute('aria-busy', on ? 'true' : 'false');
            });
          } catch (e) {}
        }
        // coming back with the browser Back button (page restored from cache) must not leave the button stuck loading
        window.addEventListener('pageshow', function(){ authSetGoogleLoading(false); });
        // Straight to Google and back to stittch.com/signin (signin.html), so nobody passes through the long supabase.co address.
        // https://stittch.com/signin must be listed under "Authorized redirect URIs" for this client in Google Cloud.
        const GOOGLE_CLIENT_ID = '310875677013-v4vg2v8389p4t5avq91k3oeiec81fqno.apps.googleusercontent.com';
        async function authGoogleDirect(){
          if (location.origin !== 'https://stittch.com' || !(window.crypto && crypto.subtle)) return false;
          try {
            const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
            const nonce = rnd(), state = rnd();
            const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))), b => b.toString(16).padStart(2, '0')).join('');
            localStorage.setItem('stitchGoogleTry', JSON.stringify({ nonce, state, back: location.pathname + location.search, at: Date.now() }));
            window.location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
              client_id: GOOGLE_CLIENT_ID, redirect_uri: location.origin + '/signin', response_type: 'id_token',
              scope: 'openid email profile', nonce: hash, state
            }));
            return true;
          } catch (e) { return false; }
        }
        async function authContinueWithGoogle(){
          if (document.querySelector('#auth-gate .auth-google-cta.is-loading')) return;
          authSetGoogleLoading(true);
          authSigningMark(true);
          try {
            await authAwaitPendingDiscard();
            authDarkBarsBeforeRedirect();
            const sb = getSupabaseClient();
            if (!sb) {
              authSetGoogleLoading(false);
              openAppAlertModal('Sign-in is not available right now. Please try again in a moment.');
              return;
            }
            if (await authGoogleDirect()) return;
            const { error } = await sb.auth.signInWithOAuth({
              provider: 'google',
              options: {
                // Strip any #hash so the provider's token hash lands on a clean URL.
                redirectTo: window.location.href.split('#')[0],
                // Explicit, minimal scopes: just enough to create the account (name, email, profile photo)
                scopes: 'email profile'
              }
            });
            if (error) {
              authSetGoogleLoading(false);
              openAppAlertModal(error.message || 'Could not start Google sign-in.');
            }
            // on success the browser is redirecting to Google: keep the spinner until the page unloads
          } catch (e) {
            authSetGoogleLoading(false);
            openAppAlertModal("Couldn't start Google sign-in. Please try again in a moment.");
          }
        }

        async function authContinueWithApple(){
          await authAwaitPendingDiscard();
          authDarkBarsBeforeRedirect();
          const sb = getSupabaseClient();
          if (!sb) {
            openAppAlertModal('Sign-in is not available right now. Please try again in a moment.');
            return;
          }
          try {
            const { error } = await sb.auth.signInWithOAuth({
              provider: 'apple',
              options: {
                // Strip any #hash so the provider's token hash lands on a clean URL.
                redirectTo: window.location.href.split('#')[0],
                // Apple only ever grants name/email on the FIRST authorization, and only if these scopes
                // are requested up front
                scopes: 'email name'
              }
            });
            if (error) openAppAlertModal(error.message || 'Could not start Apple sign-in.');
          } catch (e) {
            openAppAlertModal("Couldn't start Apple sign-in. Please try again in a moment.");
          }
        }

        async function restoreSessionIfSignedIn(){
          try { return await restoreSessionIfSignedInInner(); }
          finally {
            if (!window.__stitchInApp) window.__stitchIdleBoot = false;
            window.__stitchRestored = true;   // the opening skeleton in index.html waits for this
            if (window.__stitchInstalledBoot) {
              // Whatever happened, the early cover and hidden pages must not stay stuck
              try { hideAuthTransitionLoading(true); } catch (e) {}
              document.documentElement.classList.remove('installed-boot');
            }
          }
        }
        async function restoreSessionIfSignedInInner(){
          const sb = getSupabaseClient();
          // Prefer the flag index.html captured before supabase-js could strip the hash from the URL
          // (see the oauth-returning script in <head>)
          const freshOAuthRedirect = window.__stitchFreshOAuthReturn === true || /access_token|provider_token/.test(window.location.hash || '');
          if (!sb) {
            // Supabase's SDK failed to load (blocked CDN, offline, ad blocker, etc)
            if (freshOAuthRedirect) hideAuthTransitionLoading();
            document.documentElement.classList.remove('oauth-returning');
            if (freshOAuthRedirect && typeof authShowLogin === 'function') authShowLogin();
            return;
          }
          // Google/Apple OAuth redirects back to this same URL, which is a fresh page load
          if (freshOAuthRedirect) {
            window.__stitchAuthRouted = true;
            // No white "Signing you in" cover anymore. A first sign-up goes to the profile screen,
            // a returning account gets the real app.
            const landing = document.getElementById('landing-page');
            if (landing) landing.classList.add('landing-hidden');
          }
          try {
            const { data } = await sb.auth.getSession();
            const session = data && data.session;
            if (!session) { if (freshOAuthRedirect) hideAuthTransitionLoading(); return; }
            const email = session.user && session.user.email;
            // authEnterApp() hides this cover itself the moment the app shell + Home feed skeleton are
            // painted (see hideAuthTransitionLoading(true) inside it)
            if (!email) { if (freshOAuthRedirect) showAuthTransitionLoading('Signing you in', 'user', true); await authEnterApp(); if (freshOAuthRedirect) hideAuthTransitionLoading(true); return; }
            if (freshOAuthRedirect) {
              // Google/Apple already proved who this is
              const needsProfileSetup = await authCheckNeedsProfileSetup();
              if (needsProfileSetup === null) { await authAbortUnverifiedSignIn(); return; }
              // Brand-new sign-up: the "Almost there" profile screen shows with no cover and no skeleton
              if (needsProfileSetup) {
                if (!window.__stitchOAuthShownProfile) authShowCompleteProfile();
                hideAuthTransitionLoading(true);
                return;
              }
              if (window.__stitchOAuthShownProfile) { window.__stitchOAuthShownProfile = false; }
              // Existing account signing in
              showAuthTransitionLoading('Signing you in', 'user', true);
              // authEnterApp() does the actual feed/data loading, but now hides this "Signing you in"
              // cover itself as soon as the app shell + Home feed skeleton are painted (see
              // hideAuthTransitionLoading(true) inside it)
              await authEnterApp();
              hideAuthTransitionLoading(true);
              return;
            }
            if (window.__stitchIdleBoot === true || (typeof isInstalledApp === 'function' && isInstalledApp())) {
              // Installed app: stay signed in until the person signs out or uninstalls.
              // __stitchIdleBoot: the app reloaded itself after 10 minutes away (index.html), so nobody is signed out by it
              let needs = null;
              try { needs = await authCheckNeedsProfileSetup(); } catch (e) {}
              if (needs === true) { authShowCompleteProfile(); return; }
              let known = false;
              try { known = localStorage.getItem('stitchOnboarded:' + session.user.id) === '1'; } catch (e) {}
              if (needs === false || known) { await authEnterApp(); return; }
            }
            await sb.auth.signOut().catch(() => {});
            authShowLogin();
          } catch (e) { if (freshOAuthRedirect) hideAuthTransitionLoading(); }
          finally {
            // #landing-page already carries .landing-hidden by now
            document.documentElement.classList.remove('oauth-returning');
          }
        }

        // The sign-up page is on screen: the splash logo flies up and becomes the logo at the top of it, while the white fades away.
        // Anything else on screen (or no room to measure): false, and the splash simply fades.
        function splashFlyToSignUp(el){
          try {
            const logo = document.getElementById('app-splash-logo'), bg = el.querySelector('.spl-bg'), gate = document.getElementById('auth-gate');
            const mark = gate && gate.querySelector('.auth-brand-mark');
            if (!logo || !bg || !mark || !logo.animate || gate.classList.contains('auth-hidden') || gate.classList.contains('hidden')) return false;
            const cs = getComputedStyle(mark), b = mark.getBoundingClientRect();
            if (cs.display === 'none' || !b.width || b.bottom < 0 || b.top > innerHeight || getComputedStyle(gate).display === 'none') return false;
            // stitch-wordmark.png is 1598 x 477, fitted inside the box; the logo fills this share of its width
            const w = Math.min(b.width, b.height * 1598 / 477), left = /^0/.test(cs.webkitMaskPosition || cs.maskPosition || '');
            const from = logo.getBoundingClientRect(), full = Math.min(innerWidth * .44, 210);
            const dx = b.left + (left ? w / 2 : b.width / 2) - from.left, dy = b.top + b.height / 2 - from.top, k = w * 0.99499 / full;
            document.documentElement.classList.add('splash-fly');
            el.style.animation = 'none'; el.style.pointerEvents = 'none';
            const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
            bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 420, delay: calm ? 0 : 60, easing: 'ease', fill: 'both' });
            const fly = logo.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], { duration: calm ? 1 : 620, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'both' });
            let over = false;
            const land = () => { if (over) return; over = true; document.documentElement.classList.remove('splash-fly'); requestAnimationFrame(() => el.remove()); };
            fly.onfinish = land; setTimeout(land, 1100);
            return true;
          } catch (e) { document.documentElement.classList.remove('splash-fly'); return false; }
        }
        function dismissSplash(instant){
          const el = document.getElementById('app-splash');
          if (!el) return;
          if (instant) { el.remove(); return; }
          if (window.__splashLifted) return;   // index.html already opened the sign-in page
          if (window.__stitchFromSite) document.documentElement.classList.add('site-in');   // the page rises in as the sky cover fades
          else if (splashFlyToSignUp(el)) return;
          el.classList.add('splash-leaving');
          el.addEventListener('animationend', () => el.remove(), { once: true });
          setTimeout(() => { if (el.parentNode) el.remove(); }, 700);
        }
        // A Google/Apple OAuth sign-in redirects back to this same page with the session tokens in
        // the URL hash (see authContinueWithGoogle / authContinueWithApple's redirectTo)
        async function authFastRouteOAuthReturn(){
          const sb = getSupabaseClient();
          if (!sb) return;
          // Tells the first-frame script in index.html to stand down once routing has decided,
          // so it never paints a skeleton over the real screen.
          try {
            const { data } = await sb.auth.getSession();
            const session = data && data.session;
            if (!session || !session.user) return;
            const u = session.user;
            const created = Date.parse(u.created_at || '');
            const last = Date.parse(u.last_sign_in_at || '');
            const looksNew = isFinite(created) && isFinite(last) && Math.abs(last - created) < 60000;
            const knownReturning = !!(u.id && localStorage.getItem('stitchOnboarded:' + u.id) === '1');
            document.documentElement.classList.remove('oauth-returning');
            if (looksNew && u.email) {
              window.__stitchOAuthShownProfile = true;
              authShowCompleteProfile();
            } else if (u.email && knownReturning) {
              showAuthTransitionLoading('Signing you in', 'user', true);
            } else if (u.email) {
              // Unsure (e.g. a new device, or someone retrying an unfinished sign-up): ask first so a
              // new account never sees the skeleton before onboarding
              const needs = await authCheckNeedsProfileSetup();
              if (needs === true) {
                window.__stitchOAuthShownProfile = true;
                authShowCompleteProfile();
              } else if (needs === false) {
                showAuthTransitionLoading('Signing you in', 'user', true);
              }
            }
          } catch (e) {}
          window.__stitchAuthRouted = true;
        }
        const freshOAuthReturn = /access_token|provider_token/.test(window.location.hash || '');
        if (freshOAuthReturn) {
          // Cover the page BEFORE the splash comes off
          const earlyLanding = document.getElementById('landing-page');
          if (earlyLanding) earlyLanding.classList.add('landing-hidden');
          dismissSplash(true);
          // Returning account on this device: put the skeleton up this instant so the redirect never
          // shows a blank white page. A new sign-up gets nothing here and goes straight to onboarding
          try {
            const earlyUid = window.__stitchOAuthUid;
            if (earlyUid && localStorage.getItem('stitchOnboarded:' + earlyUid) === '1') {
              showAuthTransitionLoading('Signing you in', 'user', true);
            }
          } catch (e) {}
          // Decide right now (no waiting for window.onload / landing images) where this person
          // belongs, straight from the session that is already in the URL / local storage
          try { authFastRouteOAuthReturn(); } catch (e) {}
        } else if (window.__stitchSkipSplash) {
          // Not the first open (or returning from a sign-in / verification link): no splash
          dismissSplash(true);
        } else {
          // One splash for every launch: short, and only lifted once the stylesheet and the Welcome backdrop are in,
          // so the fade always lands on a finished screen.
          const splashT0 = Date.now();
          window.__stitchBgReady = true;   // no Welcome backdrop image to wait for
          // The last thing to move is the full stop. Lift a beat after it has landed, however late the first paint was.
          const splashEnd = document.querySelector('#app-splash .spl-stop');
          const splashAnim = splashEnd && splashEnd.getAnimations ? splashEnd.getAnimations()[0] : null;
          let splashDoneAt = 0;
          const liftSplash = () => {
            const waited = Date.now() - splashT0;
            // From the website: no animation to sit through. In as soon as the page and its scripts are there.
            if (window.__stitchFromSite && window.__stitchCssReady && (document.readyState !== 'loading' || waited > 4000)) { dismissSplash(); return; }
            if (!splashDoneAt && (splashAnim ? splashAnim.playState === 'finished' : waited > 2600)) splashDoneAt = Date.now();
            const done = splashDoneAt && Date.now() - splashDoneAt >= 180;
            const f = window.__festusWave, festus = f ? f.complete : window.innerWidth < 700 || document.readyState !== 'loading';   // he comes with the sign-in page, never after it
            if ((done && festus && window.__stitchCssReady && window.__stitchBgReady) || waited > (window.__stitchCssReady ? 5500 : 30000)) dismissSplash();
            else setTimeout(liftSplash, 50);
          };
          liftSplash();
        }

        window.onload = async function(){
          // A sign-up that was left before its last step never becomes an account
          if (window.__stitchFreshOAuthReturn !== true) { try { await authDiscardStalePendingOnboarding(); } catch (e) {} }
          try { await restoreSessionIfSignedIn(); } catch(e) { console.error(e); }
          // Page was reloaded while sitting on the verify-your-email screen: put them back there.
          try {
            const pendingVerifyEmail = sessionStorage.getItem(AUTH_PENDING_VERIFY_KEY);
            const gateEl = document.getElementById('auth-gate');
            if (pendingVerifyEmail && gateEl && !gateEl.classList.contains('auth-hidden') && !authIsVerifyScreenActive()) {
              authShowVerify(pendingVerifyEmail, true);
            }
          } catch (e) {}
          await Promise.all([
            loadProgress().catch(e => console.error(e)),
            loadUserNotes().catch(e => console.error(e)),
            loadRemoteGlimpses().catch(e => console.error(e)),
            loadRemotePosts().catch(e => console.error(e))
              .then(() => loadPostInteractions().catch(e => console.error(e))),
          ]);
          // Only build the app shell here if the person is already in the app. During a Google/Apple
          // return authEnterApp() builds it, and doing it here showed the Home skeleton too early.
          const gateNow = document.getElementById('auth-gate');
          const gateStillUp = !!(gateNow && !gateNow.classList.contains('auth-hidden'));
          if (!(window.__stitchFreshOAuthReturn === true && gateStillUp)) await renderApp();
        };

/* Login (phone): when the on-screen keyboard opens on the email step, slide the title, email box and Continue
   up just enough to stay visible. The back arrow is position:fixed and follows the visible top, so it stays put. */
(function authKeyboardLift(){
  const vv = window.visualViewport;
  const gate = document.getElementById('auth-gate');
  if (!gate) return;
  let shift = 0;
  // The app turns on navigator.virtualKeyboard.overlaysContent, so the page does not resize when the keyboard
  // opens. Use whichever of the two reports the keyboard.
  function kbHeight(){
    let h = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    const k = navigator.virtualKeyboard;
    if (k && k.boundingRect) h = Math.max(h, Math.round(k.boundingRect.height || 0));
    return h;
  }
  function emailBoxFocused(){
    const a = document.activeElement;
    return !!(a && (a.id === 'auth-m-entry-email' || a.id === 'auth-ve-email'));
  }
  function apply(){
    const card = gate.querySelector('.auth-card');
    if (!card) return;
    document.documentElement.style.setProperty('--auth-vv-top', Math.max(0, vv ? vv.offsetTop : 0) + 'px');
    const kb = kbHeight();
    const eligible = window.innerWidth < 700 && emailBoxFocused() && kb > 120 &&
      (gate.classList.contains('auth-email-mode') || gate.classList.contains('auth-verify-entry')) &&
      !gate.classList.contains('auth-hidden');
    let next = 0;
    if (eligible) {
      const cta = gate.querySelector('.auth-m-entry-go') || gate.querySelector('.auth-ve-send');
      const top = gate.querySelector('.auth-m-entry-hint') || gate.querySelector('.auth-ve-welcome');
      const back = gate.querySelector('.auth-back');
      if (cta && top && cta.offsetParent !== null) {
        const visTop = vv ? vv.offsetTop : 0;
        const visH = window.innerHeight - kb - visTop;
        const bottom = cta.getBoundingClientRect().bottom + shift;
        const need = Math.max(0, bottom - (visTop + visH - 16));   // Continue pill fully above the keyboard
        // title line sits level with the back arrow
        const line = top.querySelector('b') || top;
        const lr = line.getBoundingClientRect(), br = back ? back.getBoundingClientRect() : null;
        const level = br ? Math.max(0, (lr.top + lr.height / 2 + shift) - (br.top + br.height / 2)) : 0;
        next = Math.round(Math.max(need, level));
      }
    }
    if (next !== shift) {
      shift = next;
      card.style.transform = shift ? 'translateY(' + (-shift) + 'px)' : '';
    }
  }
  // Keyboard gone (hide button, back gesture, tap away): drop straight back to the normal place, no easing
  function dropNow(){
    const card = gate.querySelector('.auth-card');
    shift = 0;
    if (!card) return;
    card.style.transition = 'none';
    card.style.transform = '';
    gate.scrollTop = 0;
    try { window.scrollTo(0, 0); } catch (e) {}
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ card.style.transition = ''; }); });
  }
  let wasOpen = false;
  function watch(){
    const kb = kbHeight();
    if (kb > 120) { wasOpen = true; apply(); return; }
    if (wasOpen && kb < 60) {
      wasOpen = false;
      const a = document.activeElement;
      if (emailBoxFocused()) { try { a.blur(); } catch (e) {} }
      dropNow();
    }
  }
  if (vv) { vv.addEventListener('resize', function(){ apply(); watch(); }); vv.addEventListener('scroll', apply); }
  if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', function(){ apply(); watch(); });
  gate.addEventListener('focusin', function(){ [60, 200, 400, 650].forEach(function(ms){ setTimeout(apply, ms); }); });
  gate.addEventListener('focusout', function(){ setTimeout(function(){ if (!emailBoxFocused()) { wasOpen = false; dropNow(); } }, 30); });
  // some phones report nothing when the keyboard is hidden with its own button: poll while the box is focused
  setInterval(function(){ if (emailBoxFocused() || shift) { watch(); if (shift && !emailBoxFocused()) dropNow(); } }, 100);
  new MutationObserver(apply).observe(gate, { attributes: true, attributeFilter: ['class'] });
})();

/* Email page (phone): the page cannot be swiped or scrolled by hand, it only moves up/down by itself with the keyboard */
(function authEmailNoSwipe(){
  const gate = document.getElementById('auth-gate');
  if (!gate) return;
  function locked(){
    return window.innerWidth < 700 && !gate.classList.contains('auth-hidden') &&
      (gate.classList.contains('auth-email-mode') || gate.classList.contains('auth-verify-entry'));
  }
  gate.addEventListener('touchmove', function(e){
    if (!locked()) return;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  gate.addEventListener('scroll', function(){ if (locked() && gate.scrollTop) gate.scrollTop = 0; }, { passive: true });
  gate.addEventListener('wheel', function(e){ if (locked() && e.cancelable) e.preventDefault(); }, { passive: false });
})();
