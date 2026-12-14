import React from 'react';
import './Certificate.css';

interface CertificateProps {
  userName: string;
  courseTitle: string;
  completionDate: string;
}

const Certificate: React.FC<CertificateProps> = ({
  userName,
  courseTitle,
  completionDate
}) => {
  const certificateId = `SAT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

  const handleDownload = () => {
    // For now, we'll use window.print() which allows saving as PDF
    window.print();
  };

  return (
    <div className="certificate-container">
      <div className="certificate-wrapper">
        <div className="certificate">
          {/* Decorative Border */}
          <div className="certificate-border">
            <div className="certificate-inner-border">

              <div className="certificate-header">
                <div className="certificate-logo">
                  <span className="certificate-heading">Security Awareness Training</span>
                </div>
              </div>

              {/* Certificate Title */}
              <div className="certificate-title">
                <h1>CERTIFICATE OF COMPLETION</h1>
                <div className="certificate-divider"></div>
              </div>

              {/* Certificate Body */}
              <div className="certificate-body">
                <p className="certificate-text">This certifies that</p>

                <h2 className="certificate-name">{userName}</h2>

                <p className="certificate-text">has successfully completed the training module</p>

                <h3 className="certificate-course">{courseTitle}</h3>

                <div className="certificate-details">
                  <div className="certificate-detail-item">
                    <span className="detail-label">Completion Date:</span>
                    <span className="detail-value">{completionDate}</span>
                  </div>
                </div>
              </div>

              {/* Footer with Signature */}
              <div className="certificate-footer">
                <div className="certificate-signature-section">
                  <div className="signature-line">
                    <div className="signature-placeholder">
                      <span className="signature-text">Security Awareness</span>
                    </div>
                    <div className="signature-label">Training Program</div>
                  </div>

                  <div className="company-seal">
                    <div className="seal-circle">
                      <div className="seal-text">
                        <div className="seal-company">SAT</div>
                        <div className="seal-tech">TRAINING</div>
                      </div>
                    </div>
                    <div className="signature-label">Training Seal</div>
                  </div>
                </div>

                {/* Certificate ID */}
                <div className="certificate-id">
                  Certificate ID: {certificateId}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="certificate-actions">
          <button
            onClick={handleDownload}
            className="certificate-button certificate-button-primary"
          >
            📥 Download Certificate
          </button>
          <button
            onClick={() => window.location.href = '/employee/dashboard'}
            className="certificate-button certificate-button-secondary"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default Certificate;
