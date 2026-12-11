export const RICH_COURSES = [
  {
    _id: "22ec72-lte",
    code: "22EC72",
    title: "LTE and Beyond 5G",
    instructorName: "Dr. Parameshachari B D",
    cabin: "326, ECE Block",
    schedule: "Mon 10:05, Tue 9:00, Wed 10:05, Sat 12:35",
    capacity: 60,
    enrolledCount: 42,
    enrollmentKey: "5G2026",
    academicYear: "2026_27",
    semester: "7",
    batch: "ECE",
    startDate: "3rd Aug 2026",
    endDate: "24th Nov 2026",
    description:
      "This course provides a comprehensive understanding of the evolution from LTE to 5G mobile communication technologies. It begins with LTE technologies, key design requirements, enabling features, OFDM, SC-FDMA, MIMO, resource scheduling, and LTE network architecture. The course then explores the drivers for 5G, its major use cases, ten pillars, system concepts, and flexible 5G network architecture using SDN and NFV. It covers machine-type communications, including mMTC and URLLC, along with D2D communication and its resource management techniques. Massive MIMO systems, spectrum requirements, and 5G spectrum landscape are also discussed. The course further introduces 5G security architecture, security challenges, and potential threats. Finally, it covers Self-Organizing Networks (SON) and their evolution from UMTS and LTE towards 5G. Overall, the course develops a strong foundation in 5G technologies, architecture, applications, resource management, spectrum, security, and network optimization.",
    prerequisites: "Computer Networks and Communication Systems.",
    courseOutcomes: [
      "CO1: Study the basic technologies, features and architecture for deploying 4G.",
      "CO2: Understand the drivers and architecture for implementing 5G.",
      "CO3: Study machine-type communications along with Device-to-Device (D2D) communications for 5G deployment.",
      "CO4: Analyze the MIMO system and spectrum challenges of 5G.",
      "CO5: Study the different aspects of Security for 5G Communications and SON Evolution for 5G Mobile Networks.",
    ],
    courseFileFolders: [
      "C1_Academic_Calendar",
      "C2_Department_Calendar",
      "C3_List_of_Students",
      "C4_Class_Time_Table",
      "C5_Personal_Time_table",
    ],
    assessmentFolders: [
      "C10_Internal_Assesment_QP& Solution_all_MSE",
      "C12_Rubrics_for_Practical",
      "C15_SEE_QP& Solution",
      "C17_CIE_Ledger",
      "C18_List_of_Advanced_Learners/Slow_Learners&Action",
      "C21_Course_Exit_Survey",
      "C22_SEE_Result& Analysis",
      "C23_Final_OBE_Calculation_with_Gap_analysis& Action_Plan",
    ],
    teachingFolders: [
      "C6_Activity_on_First_Hour",
      "C7_BoS/AC_Approved_Syllabus_Copy",
      "C8_Lesson_Plan/Work_Done",
      "C11_Lab:List_of_Experiments/Assesment_Methods/Sample_Record",
      "C13_LA-MCQ/Course_Project- Sample",
      "C14_Question_Bank",
      "C16_Attendance_Theory&Lab",
      "C19_Project_Based_Learning",
      "C20_Industry_Interaction/Partial_Delivery",
    ],
    units: [
      {
        id: "u1",
        title: "Unit 1: Introduction to 4G",
        meta: "Lecture Hours: 8 | CO: 1",
        content:
          "Introduction to 4G: LTE – 4G Key Enablers for LTE 4G – OFDM, SC-FDE, SC-FDMA, Channel Dependent Multiuser Resource Scheduling, Multi-Antenna Techniques, Flat IP Architecture, LTE Network Architecture.",
        resources: [
          { name: "Page_Activity_Sample", type: "Page" },
          {
            name: "Assignment_Sample",
            type: "Assignment",
            meta: "Opened: Wednesday, 14 January 2026, 12:00 AM · Due: Wednesday, 21 January 2026, 12:00 AM",
          },
          { name: "Lesson_Activity_Sample", type: "Lesson" },
          { name: "Unit1", type: "PPT" },
        ],
      },
      {
        id: "u2",
        title: "Unit 2: Drivers for 5G & 5G Architecture",
        meta: "Lecture Hours: 9 | CO: 2",
        content:
          "Drivers for 5G: Evolution of LTE Technology to Beyond 4G – 10 Pillars of 5G – 5G use cases and system concept: Use cases and requirements, 5G system concept.\n\nThe 5G Architecture: Introduction: NFV and SDN, Basics about RAN architecture, High-level requirements for the 5G architecture, Functional architecture and 5G flexibility, Physical architecture and 5G deployment.",
        resources: [
          { name: "unit2_part1", type: "PDF" },
          { name: "UNIT2_PART2", type: "PDF" },
        ],
      },
      {
        id: "u3",
        title: "Unit 3: Machine-Type & D2D Communications",
        meta: "Lecture Hours: 8 | CO: 3 · T2: Chapter 4 (4.1–4.3), Chapter 5 (5.1–5.2)",
        content:
          "Machine-type communications: Introduction - Fundamental techniques for MTC - Massive MTC, Ultra-reliable low-latency MTC.\n\nDevice-to-Device (D2D) communications: D2D: from 4G to 5G - D2D standardization: 4G LTE D2D, D2D in 5G: research challenges, Radio resource management for mobile broadband D2D - RRM techniques for mobile broadband D2D, RRM and system design for D2D, 5G D2D RRM concept: an example.",
        resources: [
          { name: "unit3_paart1", type: "PDF" },
          { name: "DEVICE2 DEVICE COMMUNICATION", type: "PDF" },
        ],
      },
      {
        id: "u4",
        title: "Unit 4: Massive MIMO Systems & 5G Spectrum",
        meta: "Lecture Hours: 8 | CO: 4 · T2: Chapter 8 (8.1, 8.2, 8.4), Chapter 12 (12.1, 12.2)",
        content:
          "Massive multiple-input multiple-output (MIMO) systems: Introduction, Single user MIMO, Multi-user MIMO, Capacity of massive MIMO, Resource allocation and transceiver algorithms for massive MIMO, Fundamentals of baseband and RF implementations in massive MIMO.\n\nSpectrum: Introduction, 5G spectrum landscape and requirements.",
        resources: [{ name: "MODULE4_NOTES", type: "PDF" }],
      },
      {
        id: "u5",
        title: "Unit 5: Security for 5G & SON Evolution",
        meta: "Lecture Hours: 7 | CO: 5 · T3: Chapter 9 (9.1–9.3), Chapter 10 (10.1–10.2)",
        content:
          "Security for 5G Communications: Introduction, Overview of a Potential 5G Communications System Architecture, Security Issues and Challenges in 5G Communications Systems.\n\nSON Evolution for 5G Mobile Networks: Introduction, SON in UMTS and LTE.",
        resources: [{ name: "MODULE5_NOTES", type: "PDF" }],
      },
    ],
    sectionA: [
      {
        name: "Assignment 1",
        type: "Assignment",
        opened: "Thursday, 5 February 2026, 12:00 AM",
        dueOrClosed: "Due: Thursday, 12 February 2026, 12:00 AM",
      },
      {
        name: "module 1 quiz",
        type: "Quiz",
        opened: "Tuesday, 17 November 2026, 3:45 PM",
        dueOrClosed: "Closed: Tuesday, 17 November 2026, 4:14 PM",
      },
      {
        name: "module2quiz",
        type: "Quiz",
        opened: "Tuesday, 17 November 2026, 3:45 PM",
        dueOrClosed: "Closed: Tuesday, 17 November 2026, 4:25 PM",
      },
      {
        name: "MODULE3_QUIZ",
        type: "Quiz",
        opened: "Wednesday, 18 November 2026, 12:45 PM",
        dueOrClosed: "Closed: Wednesday, 18 November 2026, 12:55 PM",
      },
      {
        name: "MODULE4_QUIZ",
        type: "Quiz",
        opened: "Friday, 20 November 2026, 11:10 AM",
        dueOrClosed: "Closed: Friday, 20 November 2026, 11:10 AM",
      },
      {
        name: "MODULE5_QUIZ",
        type: "Quiz",
        opened: "Wednesday, 18 November 2026, 12:55 PM",
        dueOrClosed: "Closed: Wednesday, 18 November 2026, 1:05 PM",
      },
    ],
  },
  {
    _id: "22ec74-ann",
    code: "22EC74",
    title: "Artificial Neural Networks",
    instructorName: "Ms. Prajna K B",
    cabin: "326, ECE Block",
    schedule: "Mon 12:35, Tue 12:35, Fri 9:00, Sat 11:00",
    capacity: 65,
    enrolledCount: 51,
    enrollmentKey: "ANN2026",
    academicYear: "2026_27",
    semester: "7",
    batch: "ECE",
    startDate: "3rd Aug 2026",
    endDate: "24th Nov 2026",
    description:
      "This course covers supervised and unsupervised learning, model evaluation, ensemble methods, and deep neural networks. Students build practical intuition around gradient descent, backpropagation, regularization, convolutional architectures, and real-world ML deployment.",
    prerequisites: "Linear Algebra, Probability & Statistics, and Python Programming.",
    courseOutcomes: [
      "CO1: Formulate real-world prediction problems using supervised learning models.",
      "CO2: Apply feature engineering, regularization, and cross-validation techniques.",
      "CO3: Implement tree-based ensembles and kernel methods for structured data.",
      "CO4: Design and train multi-layer neural networks using backpropagation.",
      "CO5: Evaluate clustering, dimensionality reduction, and ethical ML considerations.",
    ],
    courseFileFolders: [
      "C1_Academic_Calendar",
      "C2_Department_Calendar",
      "C3_List_of_Students",
      "C4_Class_Time_Table",
      "C5_Personal_Time_table",
    ],
    assessmentFolders: [
      "C10_Internal_Assesment_QP& Solution_all_MSE",
      "C12_Rubrics_for_Practical",
      "C15_SEE_QP& Solution",
      "C17_CIE_Ledger",
      "C21_Course_Exit_Survey",
    ],
    teachingFolders: [
      "C6_Activity_on_First_Hour",
      "C7_BoS/AC_Approved_Syllabus_Copy",
      "C8_Lesson_Plan/Work_Done",
      "C11_Lab:List_of_Experiments/Assesment_Methods/Sample_Record",
      "C14_Question_Bank",
      "C16_Attendance_Theory&Lab",
    ],
    units: [
      {
        id: "u1",
        title: "Unit 1: Foundations & Linear Models",
        meta: "Lecture Hours: 8 | CO: 1",
        content:
          "Introduction to ML, Bias-Variance Tradeoff, Linear Regression, Logistic Regression, Gradient Descent, and Regularization (L1/L2).",
        resources: [
          { name: "Unit1_Linear_Models", type: "PPT" },
          { name: "Lab1_Gradient_Descent", type: "Assignment" },
        ],
      },
      {
        id: "u2",
        title: "Unit 2: Decision Trees, Ensembles & SVMs",
        meta: "Lecture Hours: 8 | CO: 2, 3",
        content:
          "Decision Trees (ID3, CART), Random Forests, Gradient Boosting, XGBoost intuition, and Support Vector Machines with Kernel Trick.",
        resources: [{ name: "Unit2_Ensembles_SVM", type: "PDF" }],
      },
      {
        id: "u3",
        title: "Unit 3: Neural Networks & Backpropagation",
        meta: "Lecture Hours: 9 | CO: 4",
        content:
          "Perceptrons, Activation Functions, Loss Surfaces, Backpropagation, Adam Optimizer, Dropout, and Batch Normalization.",
        resources: [{ name: "Unit3_Backprop_Notes", type: "PDF" }],
      },
      {
        id: "u4",
        title: "Unit 4: Unsupervised Learning",
        meta: "Lecture Hours: 7 | CO: 5",
        content:
          "K-Means, Hierarchical Clustering, DBSCAN, Principal Component Analysis (PCA), and t-SNE.",
        resources: [{ name: "Unit4_Clustering_PCA", type: "PDF" }],
      },
      {
        id: "u5",
        title: "Unit 5: Evaluation & Deployment",
        meta: "Lecture Hours: 6 | CO: 5",
        content:
          "ROC-AUC, Precision-Recall, Model Drift, Fairness, and Serving ML Pipelines.",
        resources: [{ name: "Unit5_MLOps_Overview", type: "PDF" }],
      },
    ],
    sectionA: [
      {
        name: "Assignment 1: Backprop from Scratch",
        type: "Assignment",
        opened: "Thursday, 5 February 2026, 12:00 AM",
        dueOrClosed: "Due: Thursday, 12 February 2026, 12:00 AM",
      },
      {
        name: "Module 1 Quiz",
        type: "Quiz",
        opened: "Tuesday, 17 November 2026, 3:45 PM",
        dueOrClosed: "Closed: Tuesday, 17 November 2026, 4:15 PM",
      },
      {
        name: "Module 2 Quiz",
        type: "Quiz",
        opened: "Wednesday, 18 November 2026, 12:45 PM",
        dueOrClosed: "Closed: Wednesday, 18 November 2026, 1:00 PM",
      },
    ],
  },
  {
    _id: "22ec71-arm",
    code: "22EC71",
    title: "ARM Programming and Optimization",
    instructorName: "Mr. Pradeep Kumar",
    cabin: "326, ECE Block",
    schedule: "Mon 1:30, Wed 12:35, Thu 12:35, Sat 10:05",
    capacity: 60,
    enrolledCount: 47,
    enrollmentKey: "ARM2026",
    academicYear: "2026_27",
    semester: "7",
    batch: "ECE",
    startDate: "3rd Aug 2026",
    endDate: "24th Nov 2026",
    description:
      "Covers ARM Cortex-M and Cortex-A processor architectures, instruction sets, Thumb-2 programming, exception handling, pipeline optimization, memory protection, and embedded C/assembly optimization techniques.",
    prerequisites: "Data Structures and Discrete Mathematics.",
    courseOutcomes: [
      "CO1: Design ER diagrams and map them to normalized relational schemas.",
      "CO2: Write complex analytical SQL queries and views.",
      "CO3: Analyze indexing structures including B+ trees and hash indexes.",
      "CO4: Apply ACID properties, serializability, and locking protocols.",
      "CO5: Understand NoSQL data models and distributed database tradeoffs.",
    ],
    courseFileFolders: [
      "C1_Academic_Calendar",
      "C2_Department_Calendar",
      "C3_List_of_Students",
      "C4_Class_Time_Table",
      "C5_Personal_Time_table",
    ],
    assessmentFolders: [
      "C10_Internal_Assesment_QP& Solution_all_MSE",
      "C12_Rubrics_for_Practical",
      "C15_SEE_QP& Solution",
      "C17_CIE_Ledger",
      "C21_Course_Exit_Survey",
    ],
    teachingFolders: [
      "C6_Activity_on_First_Hour",
      "C7_BoS/AC_Approved_Syllabus_Copy",
      "C8_Lesson_Plan/Work_Done",
      "C11_Lab:List_of_Experiments/Assesment_Methods/Sample_Record",
      "C14_Question_Bank",
      "C16_Attendance_Theory&Lab",
    ],
    units: [
      {
        id: "u1",
        title: "Unit 1: ER Modeling & Relational Algebra",
        meta: "Lecture Hours: 8 | CO: 1",
        content:
          "Database Architecture, ER & EER Diagrams, Relational Model, Relational Algebra, and Tuple Relational Calculus.",
        resources: [{ name: "Unit1_ER_Modeling", type: "PPT" }],
      },
      {
        id: "u2",
        title: "Unit 2: SQL & Normalization",
        meta: "Lecture Hours: 8 | CO: 1, 2",
        content:
          "Joins, Subqueries, Window Functions, Functional Dependencies, 1NF, 2NF, 3NF, BCNF, and Lossless Decomposition.",
        resources: [{ name: "Unit2_SQL_Normalization", type: "PDF" }],
      },
      {
        id: "u3",
        title: "Unit 3: Storage & Indexing",
        meta: "Lecture Hours: 7 | CO: 3",
        content:
          "Disk Storage, Buffer Management, B+ Trees, Static & Extendible Hashing, and Query Cost Estimation.",
        resources: [{ name: "Unit3_BPlus_Trees", type: "PDF" }],
      },
      {
        id: "u4",
        title: "Unit 4: Transactions & Concurrency",
        meta: "Lecture Hours: 8 | CO: 4",
        content:
          "ACID Properties, Conflict Serializability, Two-Phase Locking, Deadlock Handling, and ARIES Recovery.",
        resources: [{ name: "Unit4_Transactions_ARIES", type: "PDF" }],
      },
      {
        id: "u5",
        title: "Unit 5: NoSQL & Distributed Databases",
        meta: "Lecture Hours: 6 | CO: 5",
        content:
          "CAP Theorem, Document & Key-Value Stores, Sharding, and Replication Strategies.",
        resources: [{ name: "Unit5_NoSQL_Distributed", type: "PDF" }],
      },
    ],
    sectionA: [
      {
        name: "Assignment 1: Schema & B+ Tree Report",
        type: "Assignment",
        opened: "Thursday, 5 February 2026, 12:00 AM",
        dueOrClosed: "Due: Thursday, 12 February 2026, 12:00 AM",
      },
      {
        name: "Module 1 Quiz",
        type: "Quiz",
        opened: "Tuesday, 17 November 2026, 3:45 PM",
        dueOrClosed: "Closed: Tuesday, 17 November 2026, 4:15 PM",
      },
    ],
  },
];

export const ENROLLED_STORAGE_KEY = "ic_student_enrolled_courses";

export function getStoredEnrolledIds() {
  try {
    const raw = localStorage.getItem(ENROLLED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setStoredEnrolledIds(ids) {
  try {
    localStorage.setItem(ENROLLED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}
