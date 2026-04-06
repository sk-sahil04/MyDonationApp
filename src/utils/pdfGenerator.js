// src/utils/pdfGenerator.js
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Directory, Paths } from 'expo-file-system';
import { Alert } from 'react-native';

export const generateDonationPDF = async (donation, donorName, fundName, paymentMethodName) => {
  try {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Donation Receipt</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Helvetica', Arial, sans-serif;
            padding: 40px;
            background: #f0f2f5;
          }
          .receipt {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            overflow: hidden;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px 30px;
            text-align: center;
          }
          .title { font-size: 36px; font-weight: bold; margin-bottom: 10px; }
          .subtitle { font-size: 16px; opacity: 0.95; }
          .content { padding: 40px; }
          .section-title {
            font-size: 20px;
            font-weight: bold;
            color: #333;
            border-left: 4px solid #667eea;
            padding-left: 15px;
            margin-bottom: 20px;
          }
          .info-row {
            display: flex;
            padding: 12px 0;
            border-bottom: 1px solid #e0e0e0;
          }
          .info-label {
            font-weight: bold;
            width: 35%;
            color: #555;
          }
          .info-value { width: 65%; color: #333; }
          .amount { font-size: 32px; font-weight: bold; color: #4CAF50; }
          .thankyou {
            text-align: center;
            padding: 40px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          .thankyou-text { font-size: 28px; font-weight: bold; margin-bottom: 15px; }
          .footer {
            text-align: center;
            padding: 20px;
            background: #f8f9fa;
            color: #666;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <div class="title">DONATION RECEIPT</div>
            <div class="subtitle">Official Tax Receipt</div>
          </div>
          <div class="content">
            <div class="info-section">
              <div class="section-title">Receipt Information</div>
              <div class="info-row">
                <div class="info-label">Receipt Number:</div>
                <div class="info-value">${donation.donationid || donation._id}</div>
              </div>
              <div class="info-row">
                <div class="info-label">Date:</div>
                <div class="info-value">${new Date(donation.date).toLocaleDateString()}</div>
              </div>
              <div class="info-row">
                <div class="info-label">Time:</div>
                <div class="info-value">${new Date(donation.date).toLocaleTimeString()}</div>
              </div>
            </div>
            <div class="info-section">
              <div class="section-title">Donor Information</div>
              <div class="info-row">
                <div class="info-label">Donor Name:</div>
                <div class="info-value">${donorName}</div>
              </div>
            </div>
            <div class="info-section">
              <div class="section-title">Donation Details</div>
              <div class="info-row">
                <div class="info-label">Amount:</div>
                <div class="info-value amount">₹${donation.amount.toLocaleString()}</div>
              </div>
              <div class="info-row">
                <div class="info-label">Fund:</div>
                <div class="info-value">${fundName}</div>
              </div>
              <div class="info-row">
                <div class="info-label">Payment Method:</div>
                <div class="info-value">${paymentMethodName}</div>
              </div>
            </div>
          </div>
          <div class="thankyou">
            <div class="thankyou-text">🙏 Thank You! 🙏</div>
            <div>Your generosity makes a difference</div>
          </div>
          <div class="footer">
            <div>This is a computer generated receipt.</div>
            <div>Generated on: ${new Date().toLocaleString()}</div>
          </div>
        </div>
      </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html: htmlContent });
    console.log('PDF generated at:', uri);
    return uri;
  } catch (error) {
    console.error('PDF Generation Error:', error);
    throw error;
  }
};

export const sharePDF = async (fileUri) => {
  try {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share Donation Receipt'
      });
    } else {
      Alert.alert('Error', 'Sharing is not available on this device');
    }
  } catch (error) {
    console.error('Share Error:', error);
    throw error;
  }
};

export const savePDFToDevice = async (pdfUri, fileName) => {
  try {
    const customFileName = `${fileName}_${Date.now()}.pdf`;
    
    // নতুন API ব্যবহার করে ফাইল তৈরি
    const destinationFile = new File(Paths.document, customFileName);
    
    // PDF uri থেকে File অবজেক্ট তৈরি
    const sourceFile = new File(pdfUri);
    
    // ফাইল কপি করুন
    await sourceFile.copy(destinationFile);
    
    Alert.alert('Success', `PDF saved to documents directory!`, [
      { text: 'OK' },
      { text: 'Share', onPress: () => sharePDF(destinationFile.uri) }
    ]);
    
    return destinationFile.uri;
  } catch (error) {
    console.error('Save error:', error);
    Alert.alert('Error', 'Failed to save PDF. You can still share it.');
    throw error;
  }
};

export const downloadPDF = async (pdfUri, fileName) => {
  try {
    const customFileName = `${fileName}_${Date.now()}.pdf`;
    
    // নতুন API ব্যবহার করে ডাউনলোড
    const destinationFile = new File(Paths.cache, customFileName);
    const sourceFile = new File(pdfUri);
    
    await sourceFile.copy(destinationFile);
    
    Alert.alert('Success', 'PDF downloaded!', [
      { text: 'OK' },
      { text: 'Share', onPress: () => sharePDF(destinationFile.uri) }
    ]);
    
    return destinationFile.uri;
  } catch (error) {
    console.error('Download error:', error);
    Alert.alert('Error', 'Failed to download PDF');
    throw error;
  }
};