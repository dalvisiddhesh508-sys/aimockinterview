const BASE_QUESTIONS = {
  "Software Engineer": {
    Junior: [
      "What is a programming language?",
      "What is a variable?",
      "What is a loop?",
      "What is debugging?",
      "What is Git?",
      "What is an API?",
      "Difference between compiler and interpreter?",
      "What is an array?",
      "What is SDLC?",
      "What is software testing?"
    ],
    Mid: [
      "Explain OOP concepts",
      "What is REST API?",
      "What is MVC?",
      "Explain promises",
      "What is authentication?",
      "What is middleware?",
      "Difference between SQL and NoSQL",
      "Explain async/await",
      "What is scalability?",
      "Explain error handling"
    ],
    Senior: [
      "Explain system design",
      "How do you design scalable apps?",
      "Explain microservices",
      "Explain load balancing",
      "Explain CI/CD",
      "Explain caching",
      "Explain design patterns",
      "How do you mentor juniors?",
      "Explain performance optimization",
      "Explain security risks"
    ]
  },
  "Frontend Developer": {
    Junior: [
      "What is HTML?",
      "What is CSS?",
      "What is JavaScript?",
      "What is DOM?",
      "What is responsive design?",
      "What is Flexbox?",
      "What is Grid?",
      "What is a class selector?",
      "What is a click event?",
      "What is browser compatibility?"
    ],
    Mid: [
      "What is React?",
      "Difference between props and state",
      "What are hooks?",
      "What is SPA?",
      "What is lazy loading?",
      "Explain event delegation",
      "What is SEO?",
      "What is Webpack?",
      "What is accessibility?",
      "What is code splitting?"
    ],
    Senior: [
      "Explain SSR vs CSR",
      "Frontend performance optimization",
      "Explain frontend architecture",
      "Explain design systems",
      "Explain browser rendering",
      "Explain security on frontend",
      "Explain cross-browser issues",
      "Explain caching strategies",
      "Explain testing strategies",
      "Explain frontend scalability"
    ]
  },
  "Backend Developer": {
    Junior: [
      "What is Node.js?",
      "What is Express?",
      "What is HTTP?",
      "What is JSON?",
      "What is CRUD?",
      "What is middleware?",
      "What is REST?",
      "Difference between GET and POST",
      "What is a server?",
      "What is npm?"
    ],
    Mid: [
      "Explain JWT concept",
      "Explain authentication vs authorization",
      "Explain indexing",
      "Explain pagination",
      "Explain caching",
      "Explain API versioning",
      "Explain error handling",
      "Explain rate limiting",
      "Explain async processing",
      "Explain logging"
    ],
    Senior: [
      "Explain distributed systems",
      "Explain database sharding",
      "Explain message queues",
      "Explain load balancing",
      "Explain horizontal scaling",
      "Explain monitoring",
      "Explain security practices",
      "Explain deployment strategies",
      "Explain fault tolerance",
      "Explain microservices"
    ]
  },
  "Data Analyst": {
    Junior: [
      "What is data analysis?",
      "What is Excel?",
      "What is SQL?",
      "What is data cleaning?",
      "What is visualization?",
      "What is mean?",
      "What is median?",
      "What is KPI?",
      "What is a dataset?",
      "What is CSV?"
    ],
    Mid: [
      "Explain SQL joins",
      "Explain normalization",
      "What is ETL?",
      "Explain dashboards",
      "Explain trends",
      "Explain correlation",
      "Explain aggregation",
      "Explain filtering",
      "Explain outliers",
      "Explain data modeling"
    ],
    Senior: [
      "Explain data pipelines",
      "Explain predictive analytics",
      "Explain data governance",
      "Explain big data",
      "Explain A/B testing",
      "Explain data security",
      "Explain forecasting",
      "Explain ML basics",
      "Explain stakeholder communication",
      "Explain analytics scalability"
    ]
  },
  "UI/UX Designer": {
    Junior: [
      "What is UI?",
      "What is UX?",
      "What is a wireframe?",
      "What is a prototype?",
      "What is typography?",
      "What is color theory?",
      "What is spacing?",
      "What is alignment?",
      "What is usability?",
      "What is accessibility?"
    ],
    Mid: [
      "Explain user research",
      "Explain design thinking",
      "Explain usability testing",
      "Explain personas",
      "Explain user journey",
      "Explain interaction design",
      "Explain information architecture",
      "Explain responsive design",
      "Explain UX metrics",
      "Explain design systems"
    ],
    Senior: [
      "Explain design strategy",
      "Explain product design",
      "Explain design leadership",
      "Explain design audits",
      "Explain accessibility standards",
      "Explain design scalability",
      "Explain stakeholder collaboration",
      "Explain cross-platform design",
      "Explain usability audits",
      "Explain UX success metrics"
    ]
  },
  "DevOps Engineer": {
    Junior: [
      "What is DevOps?",
      "What is CI/CD?",
      "What is Docker?",
      "What is Git?",
      "What is cloud computing?",
      "What is a server?",
      "What is monitoring?",
      "What is deployment?",
      "What is automation?",
      "What is Linux?"
    ],
    Mid: [
      "Explain Docker containers",
      "Explain Kubernetes",
      "Explain CI pipelines",
      "Explain infrastructure as code",
      "Explain monitoring tools",
      "Explain logging",
      "Explain cloud services",
      "Explain scaling",
      "Explain rollback strategies",
      "Explain security basics"
    ],
    Senior: [
      "Explain system reliability",
      "Explain cloud architecture",
      "Explain disaster recovery",
      "Explain performance tuning",
      "Explain DevSecOps",
      "Explain automation strategies",
      "Explain infrastructure scaling",
      "Explain monitoring architecture",
      "Explain incident management",
      "Explain cost optimization"
    ]
  }
};

const ALL_FORMATS = [
  "Behavioral",
  "Technical",
  "Situational",
  "Role-Specific",
  "Coding",
  "Case Study"
];

const DIFFICULTY_STEPS = [
  "Easy",
  "Easy",
  "Medium",
  "Medium",
  "Medium",
  "Hard",
  "Hard",
  "Hard",
  "Expert",
  "Expert"
];

function pickFiveBaseQuestions(profession, level) {
  const roleSet = BASE_QUESTIONS[profession] || BASE_QUESTIONS["Software Engineer"];
  const levelSet = roleSet[level] || roleSet.Junior;
  return levelSet.slice(0, 5);
}

function buildFormatQuestions(profession, level) {
  return [
    {
      format: "Behavioral",
      text: `Tell me about a time you handled a challenge as a ${profession}. What did you do and what was the result?`
    },
    {
      format: "Situational",
      text: `If a high-priority issue appears right before a deadline, how would you handle it as a ${level} ${profession}?`
    },
    {
      format: "Role-Specific",
      text: `What would strong day-to-day performance look like for a ${level} ${profession} in the first 90 days?`
    },
    {
      format: "Coding",
      text: profession === "Data Analyst"
        ? "Write a simple SQL approach to find the top 3 products by monthly sales, and explain your logic."
        : `Explain step by step how you would solve a practical coding task related to ${profession} work.`
    },
    {
      format: "Case Study",
      text: `Case study: A team asks you to improve quality and delivery speed in a ${profession} project. What is your plan?`
    }
  ];
}

function getQuestions(profession, level) {
  const base = pickFiveBaseQuestions(profession, level).map((text) => ({
    text,
    format: "Technical"
  }));

  const mixed = [...base, ...buildFormatQuestions(profession, level)];

  return mixed.map((item, index) => ({
    id: `${Date.now()}-${index}`,
    text: item.text,
    format: item.format,
    difficulty: DIFFICULTY_STEPS[index] || "Medium",
    stage: `Level ${index + 1}`,
    availableFormats: ALL_FORMATS
  }));
}

module.exports = { getQuestions };
