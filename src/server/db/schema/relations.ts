import { relations } from "drizzle-orm";
import {
  deliverableAttachments,
  deliverableReviews,
  deliverables,
  milestones,
} from "./execution";
import {
  notifications,
  projectActivityLogs,
  reviews,
  simulatedPayments,
} from "./ledger";
import {
  clientProfiles,
  freelancerProfiles,
  profiles,
} from "./profiles";
import {
  bookmarks,
  projectAttachments,
  projects,
  projectSkills,
} from "./projects";
import { proposalMilestones, proposals } from "./proposals";
import { categories, freelancerSkills, skills } from "./taxonomy";

export const profilesRelations = relations(profiles, ({ one, many }) => ({
  freelancerProfile: one(freelancerProfiles, {
    fields: [profiles.id],
    references: [freelancerProfiles.profileId],
  }),
  clientProfile: one(clientProfiles, {
    fields: [profiles.id],
    references: [clientProfiles.profileId],
  }),
  notifications: many(notifications),
  activityLogs: many(projectActivityLogs),
}));

export const freelancerProfilesRelations = relations(
  freelancerProfiles,
  ({ one, many }) => ({
    profile: one(profiles, {
      fields: [freelancerProfiles.profileId],
      references: [profiles.id],
    }),
    skills: many(freelancerSkills),
    assignedProjects: many(projects),
    proposals: many(proposals),
    bookmarks: many(bookmarks),
    deliverables: many(deliverables),
    simulatedPayments: many(simulatedPayments),
    reviews: many(reviews),
  })
);

export const clientProfilesRelations = relations(
  clientProfiles,
  ({ one, many }) => ({
    profile: one(profiles, {
      fields: [clientProfiles.profileId],
      references: [profiles.id],
    }),
    projects: many(projects),
    deliverableReviews: many(deliverableReviews),
    simulatedPayments: many(simulatedPayments),
    reviewsGiven: many(reviews),
  })
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  projects: many(projects),
}));

export const skillsRelations = relations(skills, ({ many }) => ({
  freelancerSkills: many(freelancerSkills),
  projectSkills: many(projectSkills),
}));

export const freelancerSkillsRelations = relations(
  freelancerSkills,
  ({ one }) => ({
    freelancer: one(freelancerProfiles, {
      fields: [freelancerSkills.freelancerId],
      references: [freelancerProfiles.profileId],
    }),
    skill: one(skills, {
      fields: [freelancerSkills.skillId],
      references: [skills.id],
    }),
  })
);

export const projectsRelations = relations(projects, ({ one, many }) => ({
  client: one(clientProfiles, {
    fields: [projects.clientId],
    references: [clientProfiles.profileId],
  }),
  category: one(categories, {
    fields: [projects.categoryId],
    references: [categories.id],
  }),
  assignedFreelancer: one(freelancerProfiles, {
    fields: [projects.assignedFreelancerId],
    references: [freelancerProfiles.profileId],
  }),
  acceptedProposal: one(proposals, {
    fields: [projects.acceptedProposalId],
    references: [proposals.id],
    relationName: "acceptedProposal",
  }),
  skills: many(projectSkills),
  attachments: many(projectAttachments),
  proposals: many(proposals, { relationName: "projectProposals" }),
  milestones: many(milestones),
  bookmarks: many(bookmarks),
  simulatedPayments: many(simulatedPayments),
  review: one(reviews, {
    fields: [projects.id],
    references: [reviews.projectId],
  }),
  activityLogs: many(projectActivityLogs),
}));

export const projectSkillsRelations = relations(projectSkills, ({ one }) => ({
  project: one(projects, {
    fields: [projectSkills.projectId],
    references: [projects.id],
  }),
  skill: one(skills, {
    fields: [projectSkills.skillId],
    references: [skills.id],
  }),
}));

export const projectAttachmentsRelations = relations(
  projectAttachments,
  ({ one }) => ({
    project: one(projects, {
      fields: [projectAttachments.projectId],
      references: [projects.id],
    }),
    uploadedBy: one(profiles, {
      fields: [projectAttachments.uploadedByProfileId],
      references: [profiles.id],
    }),
  })
);

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  freelancer: one(freelancerProfiles, {
    fields: [bookmarks.freelancerId],
    references: [freelancerProfiles.profileId],
  }),
  project: one(projects, {
    fields: [bookmarks.projectId],
    references: [projects.id],
  }),
}));

export const proposalsRelations = relations(proposals, ({ one, many }) => ({
  project: one(projects, {
    fields: [proposals.projectId],
    references: [projects.id],
    relationName: "projectProposals",
  }),
  freelancer: one(freelancerProfiles, {
    fields: [proposals.freelancerId],
    references: [freelancerProfiles.profileId],
  }),
  proposedMilestones: many(proposalMilestones),
}));

export const proposalMilestonesRelations = relations(
  proposalMilestones,
  ({ one }) => ({
    proposal: one(proposals, {
      fields: [proposalMilestones.proposalId],
      references: [proposals.id],
    }),
  })
);

export const milestonesRelations = relations(milestones, ({ one, many }) => ({
  project: one(projects, {
    fields: [milestones.projectId],
    references: [projects.id],
  }),
  dependsOn: one(milestones, {
    fields: [milestones.dependsOnMilestoneId],
    references: [milestones.id],
    relationName: "milestoneDependency",
  }),
  deliverables: many(deliverables),
  simulatedPayment: one(simulatedPayments, {
    fields: [milestones.id],
    references: [simulatedPayments.milestoneId],
  }),
}));

export const deliverablesRelations = relations(
  deliverables,
  ({ one, many }) => ({
    milestone: one(milestones, {
      fields: [deliverables.milestoneId],
      references: [milestones.id],
    }),
    project: one(projects, {
      fields: [deliverables.projectId],
      references: [projects.id],
    }),
    submittedBy: one(freelancerProfiles, {
      fields: [deliverables.submittedByFreelancerId],
      references: [freelancerProfiles.profileId],
    }),
    attachments: many(deliverableAttachments),
    review: one(deliverableReviews, {
      fields: [deliverables.id],
      references: [deliverableReviews.deliverableId],
    }),
  })
);

export const deliverableAttachmentsRelations = relations(
  deliverableAttachments,
  ({ one }) => ({
    deliverable: one(deliverables, {
      fields: [deliverableAttachments.deliverableId],
      references: [deliverables.id],
    }),
  })
);

export const deliverableReviewsRelations = relations(
  deliverableReviews,
  ({ one }) => ({
    deliverable: one(deliverables, {
      fields: [deliverableReviews.deliverableId],
      references: [deliverables.id],
    }),
    milestone: one(milestones, {
      fields: [deliverableReviews.milestoneId],
      references: [milestones.id],
    }),
    reviewer: one(clientProfiles, {
      fields: [deliverableReviews.reviewerClientId],
      references: [clientProfiles.profileId],
    }),
  })
);

export const simulatedPaymentsRelations = relations(
  simulatedPayments,
  ({ one }) => ({
    project: one(projects, {
      fields: [simulatedPayments.projectId],
      references: [projects.id],
    }),
    milestone: one(milestones, {
      fields: [simulatedPayments.milestoneId],
      references: [milestones.id],
    }),
    client: one(clientProfiles, {
      fields: [simulatedPayments.clientId],
      references: [clientProfiles.profileId],
    }),
    freelancer: one(freelancerProfiles, {
      fields: [simulatedPayments.freelancerId],
      references: [freelancerProfiles.profileId],
    }),
  })
);

export const reviewsRelations = relations(reviews, ({ one }) => ({
  project: one(projects, {
    fields: [reviews.projectId],
    references: [projects.id],
  }),
  client: one(clientProfiles, {
    fields: [reviews.clientId],
    references: [clientProfiles.profileId],
  }),
  freelancer: one(freelancerProfiles, {
    fields: [reviews.freelancerId],
    references: [freelancerProfiles.profileId],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  recipient: one(profiles, {
    fields: [notifications.recipientProfileId],
    references: [profiles.id],
  }),
}));

export const projectActivityLogsRelations = relations(
  projectActivityLogs,
  ({ one }) => ({
    project: one(projects, {
      fields: [projectActivityLogs.projectId],
      references: [projects.id],
    }),
    actor: one(profiles, {
      fields: [projectActivityLogs.actorProfileId],
      references: [profiles.id],
    }),
  })
);
