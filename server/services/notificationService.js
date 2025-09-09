const sgMail = require('@sendgrid/mail');

// Initialize SendGrid
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

class NotificationService {
  constructor() {
    this.fromEmail = process.env.FROM_EMAIL || 'noreply@kanban-app.com';
  }

  // Send email notification
  async sendEmail(to, subject, htmlContent, textContent = null) {
    try {
      if (!process.env.SENDGRID_API_KEY) {
        console.log('SendGrid not configured, email would be sent to:', to);
        console.log('Subject:', subject);
        console.log('Content:', textContent || htmlContent);
        return { success: true, method: 'console' };
      }

      const msg = {
        to,
        from: this.fromEmail,
        subject,
        text: textContent,
        html: htmlContent,
      };

      await sgMail.send(msg);
      console.log('Email sent successfully to:', to);
      return { success: true, method: 'email' };
    } catch (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send card assignment notification
  async notifyCardAssignment(card, assignee, assignedBy) {
    const subject = `You've been assigned to a card: ${card.title}`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Card Assignment</h2>
        <p>Hello ${assignee.name},</p>
        <p>You have been assigned to a card by ${assignedBy.name}:</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #2563eb;">${card.title}</h3>
          ${card.description ? `<p>${card.description}</p>` : ''}
          ${card.due_date ? `<p><strong>Due Date:</strong> ${new Date(card.due_date).toLocaleDateString()}</p>` : ''}
        </div>
        <p>Please check your Kanban board for more details.</p>
        <p>Best regards,<br>Kanban Team</p>
      </div>
    `;
    const textContent = `
      Card Assignment
      
      Hello ${assignee.name},
      
      You have been assigned to a card by ${assignedBy.name}:
      
      Title: ${card.title}
      ${card.description ? `Description: ${card.description}` : ''}
      ${card.due_date ? `Due Date: ${new Date(card.due_date).toLocaleDateString()}` : ''}
      
      Please check your Kanban board for more details.
      
      Best regards,
      Kanban Team
    `;

    return await this.sendEmail(assignee.email, subject, htmlContent, textContent);
  }

  // Send due date reminder
  async notifyDueDateReminder(card, assignee) {
    const subject = `Reminder: Card due soon - ${card.title}`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Due Date Reminder</h2>
        <p>Hello ${assignee.name},</p>
        <p>This is a reminder that your card is due soon:</p>
        <div style="background-color: #fef2f2; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <h3 style="margin-top: 0; color: #dc2626;">${card.title}</h3>
          ${card.description ? `<p>${card.description}</p>` : ''}
          <p><strong>Due Date:</strong> ${new Date(card.due_date).toLocaleDateString()}</p>
        </div>
        <p>Please make sure to complete this task on time.</p>
        <p>Best regards,<br>Kanban Team</p>
      </div>
    `;
    const textContent = `
      Due Date Reminder
      
      Hello ${assignee.name},
      
      This is a reminder that your card is due soon:
      
      Title: ${card.title}
      ${card.description ? `Description: ${card.description}` : ''}
      Due Date: ${new Date(card.due_date).toLocaleDateString()}
      
      Please make sure to complete this task on time.
      
      Best regards,
      Kanban Team
    `;

    return await this.sendEmail(assignee.email, subject, htmlContent, textContent);
  }

  // Send board invitation
  async notifyBoardInvitation(board, invitedUser, invitedBy) {
    const subject = `You've been invited to join board: ${board.title}`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Board Invitation</h2>
        <p>Hello ${invitedUser.name},</p>
        <p>You have been invited by ${invitedBy.name} to join the board:</p>
        <div style="background-color: #f0f9ff; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #0ea5e9;">
          <h3 style="margin-top: 0; color: #0ea5e9;">${board.title}</h3>
          ${board.description ? `<p>${board.description}</p>` : ''}
        </div>
        <p>Please log in to your Kanban account to access the board.</p>
        <p>Best regards,<br>Kanban Team</p>
      </div>
    `;
    const textContent = `
      Board Invitation
      
      Hello ${invitedUser.name},
      
      You have been invited by ${invitedBy.name} to join the board:
      
      Title: ${board.title}
      ${board.description ? `Description: ${board.description}` : ''}
      
      Please log in to your Kanban account to access the board.
      
      Best regards,
      Kanban Team
    `;

    return await this.sendEmail(invitedUser.email, subject, htmlContent, textContent);
  }

  // Send in-app notification (placeholder for future implementation)
  async sendInAppNotification(userId, type, data) {
    try {
      // This would typically store the notification in the database
      // and send it via WebSocket to the user if they're online
      console.log(`In-app notification for user ${userId}:`, { type, data });
      return { success: true, method: 'in-app' };
    } catch (error) {
      console.error('Error sending in-app notification:', error);
      return { success: false, error: error.message };
    }
  }

  // Send bulk notifications
  async sendBulkNotifications(notifications) {
    const results = [];
    for (const notification of notifications) {
      const result = await this.sendEmail(
        notification.to,
        notification.subject,
        notification.htmlContent,
        notification.textContent
      );
      results.push({ ...result, to: notification.to });
    }
    return results;
  }
}

module.exports = new NotificationService();
