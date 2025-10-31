import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Verify user is authenticated
        const user = await base44.auth.me();
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { type, data } = await req.json();

        let emailContent = {};

        switch (type) {
            case 'rsvp_confirmation':
                emailContent = {
                    subject: `🎉 You're confirmed for ${data.event_title}!`,
                    body: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); padding: 40px; text-align: center; border-radius: 10px 10px 0 0;">
                                <h1 style="color: white; margin: 0;">District 216</h1>
                            </div>
                            
                            <div style="background: #f9f9f9; padding: 40px;">
                                <h2 style="color: #4318FF;">You're Going!</h2>
                                <p style="font-size: 16px; color: #333;">Hi ${data.user_name},</p>
                                <p style="font-size: 16px; color: #333;">Your RSVP for <strong>${data.event_title}</strong> has been confirmed.</p>
                                
                                <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #4318FF;">
                                    <h3 style="margin-top: 0; color: #4318FF;">Event Details</h3>
                                    <p style="margin: 5px 0;"><strong>Date:</strong> ${data.event_date}</p>
                                    ${data.event_location ? `<p style="margin: 5px 0;"><strong>Location:</strong> ${data.event_location}</p>` : ''}
                                </div>

                                <div style="background: #fff3cd; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #ffc107;">
                                    <h3 style="margin-top: 0; color: #856404;">Your Check-In Information</h3>
                                    <p style="margin: 5px 0;"><strong>Check-In PIN:</strong> <span style="font-size: 24px; font-weight: bold; color: #4318FF;">${data.pin}</span></p>
                                    <p style="font-size: 14px; color: #856404; margin-top: 10px;">Present this PIN at the event entrance or show your QR code from the app.</p>
                                </div>

                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${data.app_url}" style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold;">View Event Details</a>
                                </div>

                                <p style="font-size: 14px; color: #666;">We can't wait to see you there!</p>
                                <p style="font-size: 14px; color: #666; margin-top: 20px;">- The District 216 Team</p>
                            </div>
                            
                            <div style="background: #333; padding: 20px; text-align: center; border-radius: 0 0 10px 10px;">
                                <p style="color: #999; font-size: 12px; margin: 0;">District 216 - The Psychedelic Social Club</p>
                            </div>
                        </div>
                    `
                };
                break;

            case 'welcome_member':
                emailContent = {
                    subject: `🎉 Welcome to District 216, ${data.user_name}!`,
                    body: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); padding: 40px; text-align: center; border-radius: 10px 10px 0 0;">
                                <h1 style="color: white; margin: 0;">Welcome to District 216</h1>
                            </div>
                            
                            <div style="background: #f9f9f9; padding: 40px;">
                                <h2 style="color: #4318FF;">The Psychedelic Social Club</h2>
                                <p style="font-size: 16px; color: #333;">Hi ${data.user_name},</p>
                                <p style="font-size: 16px; color: #333;">Welcome to your new community! Your <strong>${data.membership_tier}</strong> membership is now active.</p>
                                
                                <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #4318FF;">
                                    <h3 style="margin-top: 0; color: #4318FF;">Your Membership Details</h3>
                                    <p style="margin: 5px 0;"><strong>Tier:</strong> ${data.membership_tier} Member</p>
                                    <p style="margin: 5px 0;"><strong>Billing:</strong> ${data.billing_cycle}</p>
                                    <p style="margin: 5px 0;"><strong>Order #:</strong> ${data.order_number}</p>
                                </div>

                                <div style="background: #e8f4fd; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                    <h3 style="margin-top: 0; color: #4318FF;">Getting Started</h3>
                                    <ul style="color: #333;">
                                        <li style="margin: 10px 0;">Browse upcoming events and RSVP</li>
                                        <li style="margin: 10px 0;">Watch exclusive video content</li>
                                        <li style="margin: 10px 0;">Join the community chat</li>
                                        <li style="margin: 10px 0;">Read our latest journal articles</li>
                                        <li style="margin: 10px 0;">Complete your profile</li>
                                    </ul>
                                </div>

                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${data.app_url}" style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold;">Explore District 216</a>
                                </div>

                                <p style="font-size: 14px; color: #666;">Questions? Reply to this email or reach out to our team.</p>
                                <p style="font-size: 14px; color: #666; margin-top: 20px;">- The District 216 Team</p>
                            </div>
                            
                            <div style="background: #333; padding: 20px; text-align: center; border-radius: 0 0 10px 10px;">
                                <p style="color: #999; font-size: 12px; margin: 0;">District 216 - For Thinkers, Creators & Trailblazers</p>
                            </div>
                        </div>
                    `
                };
                break;

            case 'event_reminder':
                emailContent = {
                    subject: `📅 Reminder: ${data.event_title} is ${data.time_until}`,
                    body: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); padding: 40px; text-align: center; border-radius: 10px 10px 0 0;">
                                <h1 style="color: white; margin: 0;">Event Reminder</h1>
                            </div>
                            
                            <div style="background: #f9f9f9; padding: 40px;">
                                <h2 style="color: #4318FF;">${data.event_title}</h2>
                                <p style="font-size: 16px; color: #333;">Hi ${data.user_name},</p>
                                <p style="font-size: 16px; color: #333;">This is a reminder that you're registered for <strong>${data.event_title}</strong> happening ${data.time_until}!</p>
                                
                                <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #4318FF;">
                                    <h3 style="margin-top: 0; color: #4318FF;">Event Details</h3>
                                    <p style="margin: 5px 0;"><strong>Date & Time:</strong> ${data.event_date}</p>
                                    ${data.event_location ? `<p style="margin: 5px 0;"><strong>Location:</strong> ${data.event_location}</p>` : ''}
                                </div>

                                <div style="background: #fff3cd; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                    <p style="margin: 0; color: #856404;"><strong>Your Check-In PIN:</strong> <span style="font-size: 20px; font-weight: bold; color: #4318FF;">${data.pin}</span></p>
                                </div>

                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${data.app_url}" style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold;">View Event & QR Code</a>
                                </div>

                                <p style="font-size: 14px; color: #666;">See you soon!</p>
                                <p style="font-size: 14px; color: #666; margin-top: 20px;">- The District 216 Team</p>
                            </div>
                            
                            <div style="background: #333; padding: 20px; text-align: center; border-radius: 0 0 10px 10px;">
                                <p style="color: #999; font-size: 12px; margin: 0;">District 216</p>
                            </div>
                        </div>
                    `
                };
                break;

            case 'check_in_confirmation':
                emailContent = {
                    subject: `✅ Thanks for attending ${data.event_title}!`,
                    body: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); padding: 40px; text-align: center; border-radius: 10px 10px 0 0;">
                                <h1 style="color: white; margin: 0;">Thanks for Attending!</h1>
                            </div>
                            
                            <div style="background: #f9f9f9; padding: 40px;">
                                <h2 style="color: #4318FF;">${data.event_title}</h2>
                                <p style="font-size: 16px; color: #333;">Hi ${data.user_name},</p>
                                <p style="font-size: 16px; color: #333;">Thank you for joining us at <strong>${data.event_title}</strong>! We hope you had an amazing experience.</p>
                                
                                <div style="background: #d4edda; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #28a745;">
                                    <p style="margin: 0; color: #155724;"><strong>✓ Checked In:</strong> ${data.check_in_time}</p>
                                </div>

                                <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                    <h3 style="margin-top: 0; color: #4318FF;">What's Next?</h3>
                                    <ul style="color: #333;">
                                        <li style="margin: 10px 0;">Check out upcoming events</li>
                                        <li style="margin: 10px 0;">Share your experience in the community chat</li>
                                        <li style="margin: 10px 0;">Connect with other members</li>
                                    </ul>
                                </div>

                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${data.app_url}" style="background: linear-gradient(135deg, #4318FF 0%, #6B46FF 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: bold;">Browse More Events</a>
                                </div>

                                <p style="font-size: 14px; color: #666;">We look forward to seeing you at the next event!</p>
                                <p style="font-size: 14px; color: #666; margin-top: 20px;">- The District 216 Team</p>
                            </div>
                            
                            <div style="background: #333; padding: 20px; text-align: center; border-radius: 0 0 10px 10px;">
                                <p style="color: #999; font-size: 12px; margin: 0;">District 216</p>
                            </div>
                        </div>
                    `
                };
                break;

            default:
                return Response.json({ error: 'Invalid email type' }, { status: 400 });
        }

        // Send email using Core integration
        await base44.integrations.Core.SendEmail({
            from_name: 'District 216',
            to: data.recipient_email,
            subject: emailContent.subject,
            body: emailContent.body
        });

        return Response.json({ 
            success: true,
            message: 'Email sent successfully'
        });

    } catch (error) {
        console.error('Email error:', error);
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});