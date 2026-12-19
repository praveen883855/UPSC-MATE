 require("dotenv").config();

const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const fs = require("fs");

const serviceAccountPath =
    process.env.GOOGLE_APPLICATION_CREDENTIALS;

const serviceAccount = JSON.parse(
    fs.readFileSync(serviceAccountPath, "utf8")
);

initializeApp({
    credential: cert(serviceAccount)
});

const db = getFirestore();

async function uploadQuestions() {
    try {
        const questions = JSON.parse(
            fs.readFileSync("./questions.json", "utf8")
        );

        if (!Array.isArray(questions)) {
            throw new Error("questions.json must contain an array");
        }

        for (let i = 0; i < questions.length; i += 400) {
            const batch = db.batch();
            const chunk = questions.slice(i, i + 400);

            chunk.forEach((question) => {
                const docId = String(question.id);

                const ref = db.collection("quiz_questions").doc(docId);
                batch.set(ref, question);
            });

            await batch.commit();
        }

        console.log(
            "Success! / வெற்றிகரமாக upload ஆனது!",
            questions.length
        );

    } catch (error) {
        console.error("Upload Error / பதிவேற்றப் பிழை:", error);
    }
}

uploadQuestions();