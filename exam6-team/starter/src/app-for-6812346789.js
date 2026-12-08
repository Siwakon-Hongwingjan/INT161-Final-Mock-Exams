import express from 'express'
const STUDENT_ID = 6812346789

const app = express()
app.use(express.json())

app.set("json replacer", (key, value) =>
    typeof value === "bigint" ? value.toString() : value
);
app.use((req, res, next) => {
    res.on("close", () => {
        console.log('REQUEST METHOD:', req.method)
        console.log('REQUEST PATH:', req.path)
    });
    next()
})

// appForId.use("/api/???",yourRoute)

app.listen(3000, () => {
    console.log(`Final Exam API for ${STUDENT_ID} listening on port 3000`)
    console.log('Server is already in use. ...');
    console.log('----------------------------------------------');
})
