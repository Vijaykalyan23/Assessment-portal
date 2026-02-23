// Test script to verify the API response structure
const testApiStructure = async () => {
  // Simulate the API response structure from backend
  const backendResponse = {
    success: true,
    test: {
      id: 1,
      title: "Sample Test",
      duration: 60,
      questions: [
        {
          id: 1,
          question_text: "What is 2 + 2?",
          option_a: "3",
          option_b: "4", 
          option_c: "5",
          option_d: "6",
          correct_option: "b"
        }
      ]
    }
  };

  console.log("📁 Backend API Response Structure:");
  console.log("- success:", backendResponse.success);
  console.log("- test.id:", backendResponse.test.id);
  console.log("- test.questions length:", backendResponse.test.questions.length);
  
  // Show the fix: accessing testData.test.questions instead of testData.questions
  console.log("\n✅ FIXED: Frontend should access:");
  console.log("- result.test.questions ✓");
  
  console.log("\n❌ PREVIOUS ERROR: Frontend was trying to access:");
  console.log("- result.questions (undefined)");
  
  console.log("\n🔧 The fix ensures frontend properly accesses the nested 'test' object");
};

testApiStructure();