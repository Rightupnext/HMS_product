export type FollowUpStatus='Overdue'|'Due Today'|'Upcoming'|'Scheduled';
export type FollowUpPriority='High'|'Medium'|'Low';
export type OutreachStatus='Pending'|'Contacted'|'Not Reachable'|'Confirmed';
export type ReminderStatus='Not Sent'|'Draft Approved'|'Sent';
export type ReminderChannel='SMS'|'WhatsApp'|'Voice Call'|'Email';
export type TaskStatus='Not Assigned'|'Open'|'In Progress'|'Completed';

export type FollowUpRow={id:string;patientId:string;patientName:string;dueDate:string;mobile:string;doctor:string;fromVisit:string;advice:string;status:FollowUpStatus;appointmentId?:string;
 priority:FollowUpPriority;outreachStatus:OutreachStatus;reminderStatus:ReminderStatus;taskStatus:TaskStatus};
export type FollowUpFilters={search?:string;date?:string;status?:FollowUpStatus;doctor?:string};
export type FollowUpList={items:FollowUpRow[];stats:{listed:number;dueToday:number}};

export type FollowUpNote={id:string;text:string;by:string;at:string};
export type FollowUpReminder={channel:ReminderChannel;message:string;status:ReminderStatus;by:string;at:string};
export type FollowUpTaskInput={assignedTo:string;dueDate:string;priority:FollowUpPriority;status:Exclude<TaskStatus,'Not Assigned'>;description:string};
export type FollowUpTask=FollowUpTaskInput&{by:string;at:string};
export type FollowUpDetail=FollowUpRow&{notes:FollowUpNote[];reminders:FollowUpReminder[];task?:FollowUpTask;nextAppointment?:string};
