// Local feedback sentence pools. No network, no AI.
// Rules for every sentence: respectful, grammatical, generic (no invented facts, names,
// events or specific claims about a person or course), and gender-neutral.
// Each entry: [audience, text]. audience is 'faculty', 'subject' or 'any'.

export const TEMPLATES = Object.freeze({
  positive: {
    openers: [
      ['any', 'Overall, this was a positive experience.'],
      ['any', 'I am satisfied with how this semester went.'],
      ['faculty', 'The instructor did a good job this semester.'],
      ['faculty', 'I appreciated the instructor’s effort throughout the semester.'],
      ['subject', 'This course was a worthwhile part of the semester.'],
      ['subject', 'I found this course valuable overall.']
    ],
    bodies: [
      ['any', 'Classes were well organised and easy to follow.'],
      ['any', 'The learning environment was supportive.'],
      ['any', 'The material was relevant and useful.'],
      ['any', 'I learned a lot this semester.'],
      ['faculty', 'Concepts were explained clearly and at a comfortable pace.'],
      ['faculty', 'The instructor was approachable and willing to answer questions.'],
      ['faculty', 'The instructor showed good command of the subject.'],
      ['faculty', 'Questions in class were welcomed and answered patiently.'],
      ['faculty', 'The instructor treated students with respect.'],
      ['subject', 'The course content was well structured.'],
      ['subject', 'The topics built on each other in a logical way.'],
      ['subject', 'The workload felt reasonable for the course.'],
      ['subject', 'The course helped me build a stronger understanding of the subject.']
    ],
    closers: [
      ['any', 'Thank you for a good semester.'],
      ['any', 'Keep up the good work.'],
      ['faculty', 'I would be happy to learn from this instructor again.'],
      ['subject', 'I would recommend this course to other students.']
    ]
  },

  balanced: {
    openers: [
      ['any', 'Overall, the semester went reasonably well.'],
      ['any', 'My experience was mostly positive.'],
      ['faculty', 'The instructor’s teaching was generally effective.'],
      ['subject', 'The course was useful overall, with some room to improve.']
    ],
    bodies: [
      ['any', 'Clearer guidance on assessments would be helpful.'],
      ['any', 'Slightly more interactive sessions could improve engagement.'],
      ['any', 'Some topics could have used more examples.'],
      ['any', 'The overall structure was clear for the most part.'],
      ['faculty', 'Most concepts were explained clearly.'],
      ['faculty', 'More time for questions at the end of class would help.'],
      ['faculty', 'The instructor was generally approachable.'],
      ['subject', 'The content was relevant, though some topics felt rushed.'],
      ['subject', 'More practice problems would strengthen understanding.'],
      ['subject', 'The course structure was clear for the most part.']
    ],
    closers: [
      ['any', 'With small adjustments, it could be even better.'],
      ['any', 'Thank you for the effort this semester.']
    ]
  },

  constructive: {
    openers: [
      ['any', 'I would like to share some constructive feedback.'],
      ['any', 'I have a few suggestions that may help future students.'],
      ['faculty', 'I appreciate the instructor’s effort, and I have a few suggestions.'],
      ['subject', 'The course has potential, and a few changes could help students more.']
    ],
    bodies: [
      ['any', 'Timely feedback on assessments would help students improve.'],
      ['any', 'More worked examples would make difficult topics easier to grasp.'],
      ['any', 'A slightly slower pace on complex topics would help.'],
      ['any', 'Clearer communication about expectations would be helpful.'],
      ['faculty', 'Explaining difficult topics more slowly would help students follow along.'],
      ['faculty', 'Setting aside time for questions would be helpful.'],
      ['faculty', 'Clearer communication about deadlines would help students plan their work.'],
      ['subject', 'The course content could be organised more clearly.'],
      ['subject', 'Additional practice material would make the topics easier to understand.'],
      ['subject', 'The pace of the course could be more balanced.'],
      ['subject', 'Aligning assessments more closely with the material covered would help.']
    ],
    closers: [
      ['any', 'I hope these suggestions are helpful.'],
      ['any', 'Thank you for considering this feedback.']
    ]
  },

  // Direct criticism, stated politely: names problems plainly, never insults or exaggerates.
  critical: {
    openers: [
      ['any', 'I would like to share some honest concerns about this semester.'],
      ['any', 'My experience this semester did not fully meet my expectations.'],
      ['faculty', 'I respect the instructor’s effort, but several aspects of the teaching did not work well for me.'],
      ['subject', 'This course did not meet my expectations in several areas.']
    ],
    bodies: [
      ['any', 'The pace was often too fast to follow comfortably.'],
      ['any', 'Expectations for assessments were not communicated clearly.'],
      ['any', 'Feedback on submitted work was slow or limited.'],
      ['any', 'The material was difficult to follow without extra support.'],
      ['faculty', 'Concepts were not always explained clearly.'],
      ['faculty', 'There was little opportunity to ask questions during class.'],
      ['faculty', 'Classes often felt disorganised and hard to follow.'],
      ['faculty', 'Difficult topics were covered too quickly for most students to keep up.'],
      ['subject', 'The course content felt poorly organised.'],
      ['subject', 'The workload felt heavier than the course seemed to justify.'],
      ['subject', 'Assessments did not always match what was covered in class.'],
      ['subject', 'The learning materials were not very helpful for understanding the topics.']
    ],
    closers: [
      ['any', 'I share this respectfully, in the hope that future students benefit.'],
      ['any', 'I hope this feedback is taken constructively and leads to improvements.'],
      ['faculty', 'I believe these points can be addressed, and I hope this feedback helps.']
    ]
  },

  general: {
    openers: [
      ['any', 'Overall, the semester was a good learning experience.'],
      ['any', 'The semester went well overall.'],
      ['faculty', 'The instructor handled the class well.'],
      ['subject', 'The course covered its topics well.']
    ],
    bodies: [
      ['any', 'Class time was used effectively.'],
      ['any', 'The material was relevant and useful.'],
      ['any', 'Things were generally well organised.'],
      ['faculty', 'Lectures were clear and organised.'],
      ['faculty', 'The instructor was helpful when students had questions.'],
      ['subject', 'The content was relevant to the program.'],
      ['subject', 'The course was organised in a sensible way.']
    ],
    closers: [
      ['any', 'Thank you.'],
      ['any', 'Thanks for the semester.']
    ]
  }
});

export const TONES = Object.freeze(Object.keys(TEMPLATES));
